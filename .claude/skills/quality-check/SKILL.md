---
name: quality-check
description: このプロジェクト（Trello風タスク管理アプリ）の品質チェックを行う。テストと静的チェック（ESLint、Prettier、型、Checkstyle、SpotBugs）の実行、要件定義書・画面要件などのドキュメントと実装の照合、React と Spring Boot の標準から外れる書き方の指摘をまとめて行う。「品質チェックして」「lint をかけて」「静的チェックして」「レビューして」「ドキュメントと合っているか確認して」「実装がおかしくないか見て」と言われたときや、機能を実装し終えて PR を作る前には、スキル名を指定されなくても必ずこのスキルを使う。
---

# 品質チェック

3つを順に確認して、最後にまとめて報告する。**チェックするだけ**の依頼では、ファイルを直さない。直すことも頼まれた場合は、`CLAUDE.md` のとおり Issue とブランチを用意してから直す。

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

## 4. 画面で確認する（必要な場合）

画面の見た目や操作は、テストだけでは分からない。確認する場合は、スキル `start-servers` で起動する。**開発用データベースのデータを、確認のために消さない**（`backend/dev-data/seed.sql` は全データを消すので、流す前に必ず確認する）。

## 5. 報告の形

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
