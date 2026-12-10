# アーキテクチャ概要

[要件定義書に戻る](../requirements.md)

- 作成日: 2026-12-10

このアプリが「どんな部品でできていて、どうつながって動くか」をまとめる。使う技術を選んだ理由とバージョンは[技術選定](tech-stack.md)、API の一覧は [backend/README.md](../../backend/README.md)、テーブルの詳しい内容は[データ要件](../requirements/data.md)に書く。AWS で動かす場合の構成（案）は[アーキテクチャ概要（AWS 版）](architecture-aws.md)にまとめる。

## 1. 全体の構成

ブラウザ、フロントエンド、バックエンド、データベースの4つでできている。すべて自分のPCで動かす。

```mermaid
flowchart LR
    browser["ブラウザ<br>React の画面が動く"]
    vite["Vite 開発サーバー<br>127.0.0.1:5173"]
    api["Spring Boot<br>127.0.0.1:8080"]
    db[("PostgreSQL（Docker）<br>127.0.0.1:5432")]
    browser -->|画面の取得と /api| vite
    vite -->|/api を中継| api
    api -->|SQL| db
```

| 部品 | 役割 |
|---|---|
| ブラウザ | 画面を表示し、操作を受け付ける |
| Vite 開発サーバー | 画面のファイルをブラウザに渡し、`/api` で始まる依頼を Spring Boot に中継する |
| Spring Boot | 入力のチェックと、カードやリストを扱う処理を行う |
| PostgreSQL | データを保存する |

- ブラウザから見た接続先は 5173 だけなので、CORS（別の接続先を許可する設定）は要らない
- どれも `127.0.0.1` で待ち受けるので、ほかのPCからは接続できない

## 2. バックエンド

場所は `backend/src/main/java/com/example/backend/`。処理を3つの層に分けている。

```mermaid
flowchart TD
    controller["Controller<br>HTTP の受け口"]
    service["Service<br>処理のルール、トランザクション"]
    repository["Repository<br>データベースの読み書き"]
    db[("PostgreSQL")]
    controller --> service --> repository --> db
```

| 層 | 役割 | クラス |
|---|---|---|
| Controller | URL と HTTP メソッドを受け取り、入力をチェックして Service を呼ぶ | `BoardController`、`ListController`、`CardController`、`LabelController` |
| Service | 並び順の付け直しなどの処理を行う。1つのメソッドが1つのトランザクション | `BoardService`、`ListService`、`CardService`、`LabelService` |
| Repository | データベースを検索・保存する（Spring Data JPA） | `ListRepository`、`CardRepository`、`LabelRepository`、`CompletionRepository` |

層のほかに、次のクラスがある。

| 種類 | 役割 |
|---|---|
| エンティティ（`ListEntity`、`Card`、`Label`、`Completion`） | テーブルの1行を表す |
| DTO（`board/dto/`） | API で受け取る形と返す形。エンティティはそのまま返さない |
| `NotFoundException` | 対象がないときに投げる。404 の応答になる |

テーブルは Flyway が `backend/src/main/resources/db/migration/` の SQL から作る。Hibernate は、エンティティとテーブルが合っているかを確認するだけで、テーブルを変えない。

## 3. データの形

```mermaid
erDiagram
    lists ||--o{ cards : "持つ"
    labels |o--o{ cards : "優先度"
    completions {
        bigint id
        timestamptz completed_at
    }
```

- リストを削除すると、中のカードもデータベースが削除する
- カードに付けられるラベル（優先度）は1つまで
- `completions` は完了の記録で、ほかのテーブルとはつながらない。行の数が、完了した個数になる

## 4. フロントエンド

場所は `frontend/src/`。

| フォルダ | 役割 |
|---|---|
| `components/` | 画面の部品。ボード画面の中心は `Board/Board.tsx` |
| `api/` | サーバーとの通信。`client.ts` が `fetch` を行い、`use〜.ts` が TanStack Query で読み込みと保存を扱う |
| `utils/` | 画面に依存しない計算（日付、並びの変換など） |

データの扱い方は次のとおり。

- ボードのデータは、`GET /api/board` でリストとカードをまとめて取得する
- 正しいデータはデータベースにある。保存した後はボードを取り直して、画面を合わせる
- ドラッグ＆ドロップのときだけ、保存が終わるまで仮の並びを表示する。失敗したら元の並びに戻る

## 5. 処理の流れの例: カードを追加する

```mermaid
sequenceDiagram
    participant U as 利用者
    participant F as React の画面
    participant C as CardController
    participant S as CardService
    participant D as PostgreSQL
    U->>F: タイトルを入力して追加
    F->>C: POST /api/lists/{listId}/cards
    C->>C: 入力チェック（空でない、100文字以内）
    C->>S: createCard
    S->>D: ロックを取り、リストの有無と末尾の番号を調べる
    S->>D: INSERT
    S-->>C: CardDto
    C-->>F: 201 Created
    F->>C: GET /api/board（取り直し）
    C-->>F: ボード全体
    F-->>U: 新しいカードを表示
```

最後の取り直しは、実際には `BoardController` が受ける。

## 6. 設計のポイント

| ポイント | 内容 | 理由 |
|---|---|---|
| 並び順は番号で持つ | `position` を 1 から振り、移動や削除のたびに付け直す | 画面の並びを、再起動しても同じにする |
| 番号の書き換えは順番に行う | 登録・移動・並べ替え・削除では、先にデータベースのロックを取る（`lockPositions`） | 処理が同時に来ても、番号が重ならない |
| 失敗したら何も変えない | Service の処理はトランザクションにする | 例えば「完了」で、カードの削除だけが成功することを防ぐ |
| 変えた列だけ更新する | `Card` に `@DynamicUpdate` を付ける | タイトルと期限の保存が重なっても、古い値で上書きしない |
| エラーの形をそろえる | 標準の ProblemDetail（RFC 9457）で返す | 画面や調査で扱いやすい |
