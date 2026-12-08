# フロントエンド

React 19 + TypeScript 6 + Vite 8 で作る画面。使う技術は[技術選定](../docs/design/tech-stack.md)に書く。

今は、ボード画面（リスト・カード・ラベル・期限）の表示、リストとカードの追加、カード詳細画面でのタイトル・期限・説明・ラベルの編集、リスト名の編集、カードとリストのドラッグ＆ドロップ、カードとリストの削除まで。

## 必要なもの

- Node.js 26（npm は付属）
- 動いているバックエンドとデータベース（[backend/README.md](../backend/README.md)）

## 使い方

PowerShell で、この `frontend` フォルダに移動して実行する。初回は先に `npm install` をする。

| したいこと                 | コマンド                                              |
| -------------------------- | ----------------------------------------------------- |
| 初回の準備                 | `npm install`                                         |
| 開発サーバーを起動する     | `npm run dev`                                         |
| 停止する                   | 起動した画面で Ctrl + C                               |
| テストする                 | `npm test`                                            |
| 静的チェックする           | `npm run lint`                                        |
| チェックをまとめて実行する | `npm run check`（lint、整形の確認、型の確認、テスト） |
| 書式をそろえる             | `npm run format`                                      |
| 本番用にビルドする         | `npm run build`                                       |

## 画面を表示する手順

初回は、先に `.env` の用意（[backend/README.md](../backend/README.md) の「データベースの用意」）と `npm install` をする。手順 1、2 は、プロジェクトの一番上のフォルダで実行する。

1. データベースを起動する: `docker compose up -d`
2. バックエンド（8080）とフロントエンド（5173）を起動する: `.\scripts\start-dev.ps1`
3. 動作確認用のデータを入れる（[backend/README.md](../backend/README.md) の「テストデータの投入」。**今あるデータはすべて消える**）
4. ブラウザ（Chrome / Edge）で <http://127.0.0.1:5173> を開く

3 つのリスト（未着手・作業中・完了）と 7 枚のカードが表示されれば成功。期限が過ぎたカードは赤で表示される。

バックエンドが止まっているときは「データを読み込めませんでした。」と［再読み込み］が出る。

## `/api` の中継

開発サーバー（`127.0.0.1:5173`）は、`/api` で始まる要求を Spring Boot（`127.0.0.1:8080`）へ中継する（[vite.config.ts](vite.config.ts)）。そのため、バックエンドに CORS の設定は要らない。

## フォルダ

```
src/api/         バックエンドとのやりとり（型、fetch、TanStack Query）
src/components/  画面の部品。CSS Modules
                 Board/（ボード、リスト、カード）、Modal/（重ねる画面）、
                 SaveError/（保存の失敗）、ErrorBoundary/（描画の失敗）
src/utils/       日付の整形など
src/test/        テストの共通設定
```
