---
name: quality-check
description: このプロジェクト（Trello風タスク管理アプリ）の品質チェックを行う。テストと静的チェック（ESLint、Prettier、型、Checkstyle、SpotBugs）の実行、Terraform（AWS の構成）とデプロイ用スクリプトの確認、要件定義書・画面要件などのドキュメントと実装の照合、React と Spring Boot の標準から外れる書き方の指摘をまとめて行う。「品質チェックして」「lint をかけて」「静的チェックして」「レビューして」「ドキュメントと合っているか確認して」「実装がおかしくないか見て」「Terraform を確認して」「インフラの設定を確認して」と言われたときや、機能を実装し終えて PR を作る前には、スキル名を指定されなくても必ずこのスキルを使う。
---

# 品質チェック

1〜4を順に確認して、最後にまとめて報告する。**チェックするだけ**の依頼では、ファイルを直さない。直すことも頼まれた場合は、`CLAUDE.md` のとおり Issue とブランチを用意してから直す。

## 1. テストと静的チェックを実行する

プロジェクトの一番上のフォルダで実行する。コマンドが見つからないときは、先に PATH を読み直す。

```powershell
$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')
```

| 対象 | コマンド | 中身 |
|---|---|---|
| フロントエンド | `cd frontend` して `npm run check` | ESLint、Prettier の確認、型の確認、テスト |
| フロントエンド | `cd frontend` して `npm run build` | 本番用のビルド |
| バックエンド | `cd backend` して `.\mvnw.cmd -B clean verify` | テスト、Checkstyle、SpotBugs |

- バックエンドのテストは Docker を使う。`docker ps` が失敗する場合は、Docker Desktop の起動を頼む。
- `npm run check` は最初の失敗で止まる。直した後は、最初から実行し直す。
- 指摘を消すために、ルールを弱めたり `eslint-disable` や除外を足したりしない。どうしても必要な場合は、理由をコメントに書き、報告にも載せる。

## 2. ドキュメントと実装を照合する

ドキュメントを正とする。次の表の順に読み、1項目ずつ、対応するコードかテストを確認する。READMEの説明や記憶で「できている」と判断しない。

| ドキュメント | 見ること |
|---|---|
| `docs/requirements/functions.md` | 機能（F-xx）の完了条件、入力のルール（画面とバックエンドの両方） |
| `docs/requirements/screens.md` | 画面の構成図にある文字やボタン、画面操作、共通のルール、メッセージの文言 |
| `docs/requirements/non-functional.md` | 各項目（N-xx）の「確認方法」 |
| `docs/requirements/data.md` | データの関係と削除の決まり（`backend/src/main/resources/db/migration` と合っているか） |
| `docs/requirements/use-cases.md` | 基本の流れと例外の流れ |
| `docs/requirements.md` | 対象外（スコープ）の機能が入っていないか、決定事項に反していないか |

見落としやすい点:

- 保存に失敗した場合（バックエンドを止めた状態を含む）の表示と、画面の戻り方
- キーボードの操作（Esc、Enter、Tab、日本語の変換中）
- 画面の構成図にあるのに、表示していない見出しや部品

## 3. 標準から外れる書き方を確認する

道具では見つからない点を、コードを読んで確認する。

**バックエンド（Spring Boot）**
- Controller は受付だけ、処理は Service、DB操作は Repository になっているか
- 変更する処理に `@Transactional` があるか。並び順の番号を変える処理は `lockPositions()` を最初に呼んでいるか
- 入力は DTO と Bean Validation で確認しているか。Entity をそのまま返していないか
- 404 は `NotFoundException`、テーブルの変更は新しい Flyway のファイル（適用済みのファイルは書き換えない）
- 秘密の情報が Git に入るファイルに書かれていないか

**フロントエンド（React）**
- 通信は `src/api/` にまとめ、サーバーのデータは TanStack Query で扱っているか
- 同じ処理や表示を複数の場所に書いていないか（`SaveError`、`Modal`、`isComposing` などを使う）
- 重ねて表示する画面は `Modal`（`<dialog>`）を使っているか
- ボタンや入力欄に、画面を読み上げるソフトが分かる名前があるか（`eslint-plugin-jsx-a11y` は入れていないので、目で確認する）

## 4. Terraform とデプロイ用スクリプトを確認する

`infra/app/` がある場合に行う。**チェックでは `apply`、`destroy`、リソースの起動や停止をしない。** `plan` は AWS を読むだけで、中身を変えない。

| 確認 | コマンド（一番上のフォルダから） | 合格の目安 |
|---|---|---|
| 書式 | `terraform -chdir=infra/app fmt -check -recursive` | 何も表示されない |
| 構文 | `terraform -chdir=infra/app validate`（未初期化なら先に `init`） | `Success` |
| コードと実物の差 | `terraform -chdir=infra/app plan -detailed-exitcode` | 終了コード 0（差なし）。2 は差があるので内容を報告する。削除と作り直しは特に注意する |
| シェルスクリプト | `bash -n infra/app/user_data.sh`、`bash -n infra/app/deploy/deploy.sh` | エラーがない |
| PowerShell | `[System.Management.Automation.Language.Parser]::ParseFile()` で `scripts/*.ps1` を読む | 構文エラーがない |
| 改行 | `git ls-files --eol infra` で、`.sh`、`.service`、`.conf` を見る | `i/lf` |

`plan` には AWS へのログイン（`aws login`）が必要。できない場合は「確認していないこと」に書く。

コードを読んで確認する点:

- **接続の制限（N-10）:** セキュリティグループの受信が、自宅の IP アドレスからの 80 番と、EC2 から RDS への 5432 番だけか。`0.0.0.0/0` の受信がないか
- **公開の防止:** RDS の `publicly_accessible` が `false`、S3 の公開ブロックが有効か
- **秘密の情報:** パスワードや鍵がコードにないか。`git ls-files infra` に `.tfstate`、`.tfvars`（見本を除く）、`.tfplan` がないか
- **権限:** EC2 のロールに、必要以上の権限がないか
- **料金（無料の範囲を厳守）:** NAT Gateway、ロードバランサー、Elastic IP、Secrets Manager、2台構成（`multi_az`）などの、料金が増えるものがないか。サイズが大きくなっていないか。起動したままのサーバーがないか
- **ドキュメントとの一致:** `docs/design/architecture-aws.md` の構成図と設定値が、コードと合っているか

`tflint`、`trivy` などの追加の道具は使っていない。入れる場合は、先にユーザーに確認する。

## 5. 画面で確認する（必要な場合）

画面の見た目や操作は、テストだけでは分からない。確認する場合は、スキル `start-servers` で起動する。**開発用データベースのデータを、確認のために消さない**（`backend/dev-data/seed.sql` は全データを消すので、流す前に必ず確認する）。

## 6. 報告の形

```
## 結果
（全体を1〜2文で）

## 実行したチェック
| チェック | 結果（成功 / 失敗、件数） |

## ドキュメントと違う点
| 番号（F-xx、N-xx など） | 内容 | 場所 | 確かめ方（実行した / コードを読んだだけ） |

## 標準から外れる点
（重要なものから。理由を一言添える）

## 確認していないこと
```

- 実行して確かめたことと、コードを読んで判断したことを区別する。
- 実行していないチェックを「成功」と書かない。
- ユーザーは学習中なので、専門用語には短い説明を添え、なぜ問題なのかを書く。
