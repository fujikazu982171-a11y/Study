# AWS へのデプロイ。ビルドして S3 に置き、EC2 に配置させる
#   .\scripts\deploy.ps1        起動（止まっていれば）してデプロイする
#   .\scripts\deploy.ps1 -Stop  EC2 と RDS を停止する（料金を抑える）
param([switch]$Stop)

$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$app = Join-Path $root 'infra\app'
$region = 'ap-southeast-2'

function Assert-Ok($what) {
    if ($LASTEXITCODE -ne 0) { throw "$what に失敗しました" }
}

function Get-Output($name) {
    $value = terraform "-chdir=$app" output -raw $name
    Assert-Ok "terraform output $name"
    return $value
}

function Get-DbStatus {
    aws rds describe-db-instances --region $region --db-instance-identifier study-db --query 'DBInstances[0].DBInstanceStatus' --output text
}

$id = Get-Output 'instance_id'

if ($Stop) {
    aws ec2 stop-instances --region $region --instance-ids $id --query 'StoppingInstances[0].CurrentState.Name' --output text
    Assert-Ok 'EC2 の停止'
    if ((Get-DbStatus) -eq 'available') {
        aws rds stop-db-instance --region $region --db-instance-identifier study-db --query 'DBInstance.DBInstanceStatus' --output text
        Assert-Ok 'RDS の停止'
    }
    return
}

$bucket = Get-Output 'deploy_bucket'
$dbHost = Get-Output 'db_address'

Write-Host '== ビルド'
Push-Location (Join-Path $root 'backend')
try { .\mvnw.cmd -q -B package -DskipTests; Assert-Ok 'バックエンドのビルド' } finally { Pop-Location }
Push-Location (Join-Path $root 'frontend')
try { npm run build; Assert-Ok 'フロントエンドのビルド' } finally { Pop-Location }

Write-Host '== RDS と EC2 を起動'
$status = Get-DbStatus
if ($status -eq 'stopping') {
    do { Start-Sleep -Seconds 20; $status = Get-DbStatus } while ($status -eq 'stopping')
}
if ($status -eq 'stopped') {
    aws rds start-db-instance --region $region --db-instance-identifier study-db --query 'DBInstance.DBInstanceStatus' --output text
    Assert-Ok 'RDS の起動'
}
aws rds wait db-instance-available --region $region --db-instance-identifier study-db
Assert-Ok 'RDS の起動待ち'
aws ec2 start-instances --region $region --instance-ids $id --query 'StartingInstances[0].CurrentState.Name' --output text
Assert-Ok 'EC2 の起動'
aws ec2 wait instance-status-ok --region $region --instance-ids $id
Assert-Ok 'EC2 の起動待ち'

Write-Host '== S3 に送る'
$dist = Join-Path $env:TEMP 'study-dist.tar.gz'
& "$env:SystemRoot\System32\tar.exe" -czf $dist -C (Join-Path $root 'frontend\dist') .
Assert-Ok '画面ファイルの圧縮'
$files = @{
    'app.jar'       = Join-Path $root 'backend\target\backend-0.0.1-SNAPSHOT.jar'
    'dist.tar.gz'   = $dist
    'study.service' = Join-Path $app 'deploy\study.service'
    'nginx.conf'    = Join-Path $app 'deploy\nginx.conf'
    'deploy.sh'     = Join-Path $app 'deploy\deploy.sh'
}
foreach ($name in $files.Keys) {
    aws s3 cp $files[$name] "s3://$bucket/release/$name" --region $region --only-show-errors
    Assert-Ok "$name の送信"
}

Write-Host '== EC2 に配置'
$commands = @(
    'set -e'
    'work=$(mktemp -d)'
    # まとめてコピーすると一覧の権限が要るので、1つずつ取り出す
    "for name in $($files.Keys -join ' '); do aws s3 cp --only-show-errors --region $region s3://$bucket/release/`$name `$work/`$name; done"
    "bash `$work/deploy.sh $bucket $dbHost $region"
    'rm -rf $work'
)
$json = Join-Path $env:TEMP 'study-deploy.json'
[IO.File]::WriteAllText($json, (@{ commands = $commands } | ConvertTo-Json))
$command = aws ssm send-command --region $region --instance-ids $id --document-name AWS-RunShellScript --parameters "file://$json" --query Command.CommandId --output text
Assert-Ok 'コマンドの送信'
do {
    Start-Sleep -Seconds 10
    $result = aws ssm get-command-invocation --region $region --command-id $command --instance-id $id --query Status --output text
} while ($result -eq 'Pending' -or $result -eq 'InProgress')
aws ssm get-command-invocation --region $region --command-id $command --instance-id $id --query '[StandardOutputContent,StandardErrorContent]' --output text
if ($result -ne 'Success') { throw "デプロイに失敗しました（$result）" }

$ip = aws ec2 describe-instances --region $region --instance-ids $id --query 'Reservations[0].Instances[0].PublicIpAddress' --output text
Write-Host "== 完了: http://$ip/"
Write-Host '使い終わったら .\scripts\deploy.ps1 -Stop で停止してください。'
