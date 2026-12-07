---
name: start-servers
description: このプロジェクトのバックエンド（Spring Boot、8080）とフロントエンド（Vite、5173）の開発サーバーを起動・再起動・停止する。ポートが競合していたら、使っているプロセスを止めて、必ず既定のポートで起動する。「サーバーを起動して」「動かして」「画面を確認して」「動作確認して」「ポートが使われている」「Address already in use」「EADDRINUSE」「5173 が 5174 になった」など、サーバーを立ち上げる場面では、ユーザーが明示しなくても必ずこのスキルを使う。ブラウザでの確認や画面の目視の前にも使う。
---

# 開発サーバーの起動（ポート固定）

バックエンドは **8080**、フロントエンドは **5173** で動かす。別のポートでは動かさない。

理由: フロントエンドの Vite は `/api` を `127.0.0.1:8080` へ中継する（`frontend/vite.config.ts`）。バックエンドがずれると画面はデータを取れず、フロントエンドがずれるとブラウザで開く先が変わって、確認が食い違う。一時的な別ポートでも動かないので、逃げずに既定のポートを空ける。

## 手順

1. **DB を確認する**: `docker ps` に `study-db` が Up で出ること。出ていなければプロジェクトの一番上のフォルダで `docker compose up -d`。DB（5432）は止めない。
2. **スクリプトで起動する**: プロジェクトの一番上のフォルダで実行する。ポートが使われていれば、占有プロセスを止めてから起動し、待ち受けが始まるまで確認する。止める前の確認は不要（ユーザーが常時許可している）。

   ```powershell
   .\scripts\start-dev.ps1            # バックエンドとフロントエンド
   .\scripts\start-dev.ps1 backend    # バックエンドだけ（初回は 1〜2 分かかる）
   .\scripts\start-dev.ps1 frontend   # フロントエンドだけ
   .\scripts\start-dev.ps1 -StopOnly  # 止めるだけ
   ```

3. **動いたことを確かめる**。起動した、という表示だけで済ませない。
   - `curl http://127.0.0.1:8080/api/health` が `{"status":"ok"}`
   - `curl http://127.0.0.1:5173/api/board` が JSON を返す（中継まで通っている証拠）
   - 画面は <http://127.0.0.1:5173>

## うまくいかないとき

- スクリプトが失敗したら、ログ `%TEMP%\study-dev-logs\backend.err.log`、`backend.out.log`、`frontend.err.log`、`frontend.out.log` を読んで原因を直す。ポートを変えて回避しない。
- 手で止めるときは、ポート番号を指定して、その持ち主だけを止める。
  ```powershell
  Get-NetTCPConnection -LocalPort 8080 -State Listen | ForEach-Object { taskkill /PID $_.OwningProcess /T /F }
  ```
  `/T` は、`mvnw` や `npm` が起動した子プロセスもまとめて止めるために付ける。
- バックエンドが DB につながらないときは、`.env` の `POSTGRES_PASSWORD` を `DB_PASSWORD` として渡す必要がある（スクリプトは自動で行う）。手で起動するときは忘れない。

## やってはいけないこと

- `--port`、`--server.port`、`SERVER_PORT`、`-Dserver.port` でポートを変える。hook（`.claude/hooks/block-port-override.ps1`）が拒否する。
- 8080 と 5173 以外のポート（特に DB の 5432）の持ち主を止める。
- `npm run dev` や `mvnw spring-boot:run` を、ポートを空けずに直接実行する（競合時に Vite が失敗する、またはバックエンドが古いプロセスと混在する）。
