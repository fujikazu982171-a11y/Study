# バックエンド

Spring Boot で作る API。使う技術は[技術選定](../docs/design/tech-stack.md)に書く。

データベース（PostgreSQL 18）は Docker で起動し、Spring Data JPA と Flyway でつなぐ。テーブルは Flyway の移行ファイル（`src/main/resources/db/migration`）で作り、バックエンドの起動時に反映される。

## 必要なもの

- JDK 25（Maven のインストールは要らない）
- Docker Desktop（データベースとテストで使う）

## データベースの用意

プロジェクトの一番上のフォルダ（`compose.yaml` がある場所）で実行する。

| したいこと | コマンド |
|---|---|
| 初回の準備 | `Copy-Item .env.example .env`（`.env` のパスワードは好きな値に変えてよい） |
| 起動する | `docker compose up -d` |
| 停止する | `docker compose stop` |
| データも全部消して作り直す | `docker compose down -v` |

バックエンドは、`backend` フォルダから起動すると一番上のフォルダの `.env` を読む。環境変数 `DB_URL`、`DB_USER`、`DB_PASSWORD` を設定した場合は、そちらを使う。パスワードの既定値はないので、`.env` がないとデータベースにつながらない。`.env` は Git に登録しない。

## 使い方

PowerShell で、この `backend` フォルダに移動して実行する。先にデータベースを起動しておく。

| したいこと | コマンド |
|---|---|
| 起動する | `.\mvnw.cmd spring-boot:run` |
| 停止する | 起動した画面で Ctrl + C |
| テストする | `.\mvnw.cmd test`（Docker が動いている必要がある。テスト用のデータベースは自動で作られて消える） |
| テストと静的チェックをする | `.\mvnw.cmd verify` |

起動したら、ブラウザで次のURLを開いて確認する。

- <http://127.0.0.1:8080/actuator/health>: `"status":"UP"` ならバックエンドが動いていて、`components.db` が `UP` ならデータベースにつながっている（つながらないと 503）

## 静的チェック

`.\mvnw.cmd verify` で、テストの後に次の2つを実行する。指摘があると失敗する。

| 道具 | 見るもの | 設定 |
|---|---|---|
| Checkstyle | 書き方の決まり（名前、import、行の長さなど） | [config/checkstyle.xml](config/checkstyle.xml) |
| SpotBugs | バグになりやすい書き方 | [config/spotbugs-exclude.xml](config/spotbugs-exclude.xml)（問題ないと判断して除くもの。理由を書く） |

## コードの構成

```
board/       機能ごとの Controller（受付）、Service（処理）、Repository（DB操作）、Entity（テーブルに対応）
board/dto/   APIでやり取りするJSONの形（1ファイル1型）
```

エラーの応答は、標準の形（ProblemDetail）で返す。対象がない場合は `NotFoundException`（404）を投げる。

## 読み取りAPI

カードのラベル（優先度）は `label` に1つ入る。付けていなければ `null`。

| URL | 内容 |
|---|---|
| `GET /api/board` | リスト → カード → ラベルを並び順どおりに一括で返す |
| `GET /api/cards/{id}` | カード1枚の詳細。存在しなければ 404 |
| `GET /api/labels` | ラベルの一覧 |

## 登録API

| URL | 内容 |
|---|---|
| `POST /api/lists` | 本文 `{"name": "..."}` のリストを右端に登録し、201 で返す。名前は前後の空白を除いて1〜50文字（違反は 400） |
| `POST /api/lists/{listId}/cards` | 本文 `{"title": "..."}` のカードをリストの末尾に登録し、201 で返す。タイトルは前後の空白を除いて1〜100文字（違反は 400）。リストが存在しなければ 404 |

## 更新API

| URL | 内容 |
|---|---|
| `PATCH /api/lists/{id}` | 本文 `{"name": "..."}` でリスト名を変更し、200 で返す。名前は前後の空白を除いて1〜50文字（違反は 400）。リストが存在しなければ 404 |
| `PUT /api/lists/{id}/position` | 本文 `{"position": 1}` でリストを並べ替え、200 で返す。`position` は左から何番目か（1以上。右端より大きければ右端）。番号は1から付け直し、中のカードは変えない。項目の不足や0以下は 400。リストが存在しなければ 404 |
| `PATCH /api/cards/{id}` | 本文 `{"title": "..."}` でカードのタイトルを変更し、200 で返す。タイトルは前後の空白を除いて1〜100文字（違反は 400）。カードが存在しなければ 404 |
| `PUT /api/cards/{id}/position` | 本文 `{"listId": 2, "position": 1}` でカードを移動し、200 で返す。`position` は移動先のリストで上から何番目か（1以上。末尾より大きければ末尾）。移動元と移動先の番号は1から付け直す。項目の不足や0以下は 400。カードかリストが存在しなければ 404 |
| `PUT /api/cards/{id}/due-date` | 本文 `{"dueDate": "2026-12-10"}` でカードの期限を設定し、`{"dueDate": null}` で解除して、200 で返す。日付が正しくない、または `dueDate` の項目がなければ 400。カードが存在しなければ 404 |
| `PUT /api/cards/{id}/description` | 本文 `{"description": "..."}` でカードの説明を変更し、200 で返す。`null` や空白だけは説明なし。1000文字を超える、または `description` の項目がなければ 400。カードが存在しなければ 404 |
| `PUT /api/cards/{id}/labels/{labelId}` | カードにラベル（優先度）を付けて、200 で返す。付けられるのは1つで、別のラベルが付いていれば入れ替える。カードかラベルが存在しなければ 404 |
| `DELETE /api/cards/{id}/labels/{labelId}` | カードからラベルを外して、200 で返す（ラベル自体は残る）。カードかラベルが存在しなければ 404 |
| `PUT /api/lists/{listId}/card-order` | 本文 `{"by": "dueDate"}`（期限が早い順）か `{"by": "priority"}`（高・中・低の順）でリスト内のカードを並べ替え、204 で返す（本文なし）。期限や優先度がないカードは後ろ、順位が同じカードは元の順のまま。番号は1から付け直す。`by` がないか、ほかの値なら 400。リストが存在しなければ 404 |

## 完了API

| URL | 内容 |
|---|---|
| `POST /api/cards/{id}/complete` | カードを完了する。カードを削除して完了の記録を1件増やし、`{"totalCompleted": 3}`（これまでの合計）を 200 で返す。同じリストの残りのカードは番号を1から付け直す。カードが存在しなければ 404 |

## 削除API

| URL | 内容 |
|---|---|
| `DELETE /api/cards/{id}` | カードを削除して、204 で返す（本文なし）。ラベル自体は残る。同じリストの残りのカードは番号を1から付け直す。カードが存在しなければ 404 |
| `DELETE /api/lists/{id}` | リストを中のカードごと削除して、204 で返す（本文なし）。残りのリストは番号を1から付け直す。リストが存在しなければ 404 |

## テストデータの投入（開発用）

`backend/dev-data/seed.sql` は動作確認用のデータ。**今あるリスト・カード・ラベルはすべて消えて**、3リスト・7枚のカード・3つの優先度ラベルに置き換わる。完了の記録（`completions` テーブル）は消えないので、完了の合計は引き継がれる。リスト・カード・ラベルは、何度流しても同じ状態になる。Flyway の対象外なので、本番の初期データ（F-14）には影響しない。

プロジェクトの一番上のフォルダで、データベースを起動した状態で実行する。

```powershell
docker cp backend\dev-data\seed.sql study-db:/tmp/seed.sql
docker exec study-db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1 -f /tmp/seed.sql'
```
