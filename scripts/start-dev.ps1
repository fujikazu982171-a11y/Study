<#
.SYNOPSIS
  バックエンド / フロントエンドの開発サーバーを、必ず既定のポートで起動する。

.DESCRIPTION
  起動の前に、既定のポートを使っているプロセスがあれば止める（別のポートへは逃げない）。
  起動後、そのポートで待ち受けが始まるまで確認する。
    バックエンド   : 8080（Spring Boot）
    フロントエンド : 5173（Vite。/api を 8080 へ中継するため、ポートを変えると動かない）
  データベース（5432、Docker）には触れない。先に `docker compose up -d` で起動しておくこと。

.EXAMPLE
  .\scripts\start-dev.ps1              # 両方
  .\scripts\start-dev.ps1 backend      # バックエンドだけ
  .\scripts\start-dev.ps1 -StopOnly    # 止めるだけ（起動しない）
#>
param(
  [ValidateSet('all', 'backend', 'frontend')]
  [string]$Target = 'all',
  [switch]$StopOnly,
  [string]$RepoRoot = (Split-Path -Parent $PSScriptRoot)
)

$ErrorActionPreference = 'Stop'

$Ports = @{ backend = 8080; frontend = 5173 }
$LogDir = Join-Path $env:TEMP 'study-dev-logs'
New-Item -ItemType Directory -Force $LogDir | Out-Null

# 新しく入れた Node.js などが、今のシェルの PATH に無いことがあるため読み直す
$env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' +
  [Environment]::GetEnvironmentVariable('Path', 'User')

function Stop-PortOwner([int]$Port) {
  $conns = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
  $ids = @($conns | Select-Object -ExpandProperty OwningProcess -Unique | Where-Object { $_ -gt 4 })
  foreach ($id in $ids) {
    $name = (Get-Process -Id $id -ErrorAction SilentlyContinue).ProcessName
    Write-Host "ポート $Port を使っているプロセスを止めます: $name (PID $id)"
    # mvnw や npm が起動した子プロセスも含めて止める
    & taskkill.exe /PID $id /T /F | Out-Null
  }
  # 解放されるまで待つ
  for ($i = 0; $i -lt 20; $i++) {
    if (-not (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)) { return }
    Start-Sleep -Milliseconds 500
  }
  throw "ポート $Port を解放できませんでした。"
}

function Wait-Port([int]$Port, [string]$Name, [int]$TimeoutSec) {
  $deadline = (Get-Date).AddSeconds($TimeoutSec)
  while ((Get-Date) -lt $deadline) {
    if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) {
      Write-Host "$Name を起動しました: ポート $Port"
      return
    }
    Start-Sleep -Seconds 2
  }
  throw "$Name がポート $Port で待ち受けを始めませんでした。ログ: $LogDir"
}

function Start-Backend {
  $dir = Join-Path $RepoRoot 'backend'
  # .env のパスワードをバックエンドに渡す（値は表示しない）
  $envFile = Join-Path $RepoRoot '.env'
  if (Test-Path $envFile) {
    $line = Get-Content $envFile | Where-Object { $_ -match '^\s*POSTGRES_PASSWORD=' } | Select-Object -First 1
    if ($line) { $env:DB_PASSWORD = ($line -split '=', 2)[1].Trim() }
  }
  Start-Process -FilePath (Join-Path $dir 'mvnw.cmd') -ArgumentList 'spring-boot:run' `
    -WorkingDirectory $dir -WindowStyle Hidden `
    -RedirectStandardOutput (Join-Path $LogDir 'backend.out.log') `
    -RedirectStandardError (Join-Path $LogDir 'backend.err.log')
  Wait-Port $Ports.backend 'バックエンド' 240
}

function Start-Frontend {
  $dir = Join-Path $RepoRoot 'frontend'
  if (-not (Test-Path (Join-Path $dir 'node_modules'))) {
    Write-Host 'npm install を実行します'
    Push-Location $dir; try { npm install } finally { Pop-Location }
  }
  # vite.config.ts が strictPort: true。ポートが使われていれば、別ポートへ逃げずに失敗する
  Start-Process -FilePath 'cmd.exe' -ArgumentList '/c', 'npm run dev' `
    -WorkingDirectory $dir -WindowStyle Hidden `
    -RedirectStandardOutput (Join-Path $LogDir 'frontend.out.log') `
    -RedirectStandardError (Join-Path $LogDir 'frontend.err.log')
  Wait-Port $Ports.frontend 'フロントエンド' 60
}

$targets = if ($Target -eq 'all') { @('backend', 'frontend') } else { @($Target) }

foreach ($t in $targets) { Stop-PortOwner $Ports[$t] }
if ($StopOnly) { return }

foreach ($t in $targets) {
  if ($t -eq 'backend') { Start-Backend } else { Start-Frontend }
}

Write-Host "ログ: $LogDir"
if ($targets -contains 'frontend') { Write-Host '画面: http://127.0.0.1:5173' }
