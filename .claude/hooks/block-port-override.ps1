# PreToolUse hook: 開発サーバーのポートを上書きする起動コマンドを拒否する。
# バックエンドは 8080、フロントエンドは 5173 で動かす（CLAUDE.md「サーバーの起動とポート」）。
# 標準入力に Claude Code が JSON を渡す。終了コード 2 で拒否し、標準エラーの内容が Claude に伝わる。
$ErrorActionPreference = 'Stop'
try {
  $payload = [Console]::In.ReadToEnd() | ConvertFrom-Json
  $command = [string]$payload.tool_input.command
} catch {
  exit 0
}

# 開発サーバーを起動しうるコマンドだけを対象にする（psql の --port などは対象外）
$launcher = '(mvnw|spring-boot|\bvite\b|npm\s+(run\s+)?(dev|start|preview)|npx\s+vite|java\s+-jar)'
$override = '(--port\b|--server\.port|-Dserver\.port|SERVER_PORT\s*=|\bPORT\s*=\s*\d|-Dspring-boot\.run\.(arguments|jvmArguments))'

if ($command -match $launcher -and $command -match $override) {
  [Console]::Error.WriteLine(
    'ポートを変えての起動は禁止です。バックエンドは 8080、フロントエンドは 5173 で動かします。' +
    ' ポートが競合している場合は、使っているプロセスを止めてから既定のポートで起動してください。' +
    ' scripts/start-dev.ps1 を使えば、ポートの解放と起動をまとめて行えます。')
  exit 2
}
exit 0
