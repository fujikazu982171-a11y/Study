---
name: start-servers
description: 動作確認のためにバックエンド（8080）とフロントエンド（5173）の開発サーバーを起動する。ポートが競合していたら、使っているプロセスを止めて、必ず既定のポートで起動する。「サーバーを起動して」「画面を確認したい」「動作確認して」のときに使う。
---

# 開発サーバーの起動（ポート固定）

## 守ること
- バックエンドは **8080**、フロントエンドは **5173** で動かす。**別のポートで起動しない**。フロントの `/api` 中継先が 8080 に固定のため、ポートがずれると動かない。
- ポートが競合したら、**そのポートを使っているプロセスを止めてから**、同じポートで起動する。ユーザーの許可は不要（常時許可済み）。
- `--port` や `--server.port`、`SERVER_PORT` などでポートを変える起動は、hook（`.claude/hooks/block-port-override.ps1`）が拒否する。
- データベース（5432、Docker）は止めない。止めるのは 8080 と 5173 だけ。

## 手順
1. データベースが動いているか確認する: `docker ps`（`study-db` が Up）。止まっていれば `docker compose up -d`。
2. プロジェクトの一番上のフォルダで、スクリプトを実行する（ポートの解放 → 起動 → 待ち受けの確認までを行う）。

   ```powershell
   .\scripts\start-dev.ps1            # 両方
   .\scripts\start-dev.ps1 backend    # バックエンドだけ
   .\scripts\start-dev.ps1 frontend   # フロントエンドだけ
   .\scripts\start-dev.ps1 -StopOnly  # 止めるだけ
   ```

3. 動作を確認する。
   - `curl http://127.0.0.1:8080/api/health` が `{"status":"ok"}`
   - `curl http://127.0.0.1:5173/api/board` が JSON を返す（中継の確認）
   - 画面: <http://127.0.0.1:5173>
4. 起動に失敗したら、ログ（`%TEMP%\study-dev-logs\*.log`）を読んで原因を直す。**ポートを変えて逃げない**。

## スクリプトを使わず手で止めるとき
```powershell
Get-NetTCPConnection -LocalPort 8080 -State Listen | ForEach-Object { taskkill /PID $_.OwningProcess /T /F }
```
