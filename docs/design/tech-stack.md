# 技術選定

[要件定義書に戻る](../requirements.md)

- 作成日: 2026-12-05

指定された技術は、Java と Spring Boot（バックエンド）、React（フロントエンド。Next.js は使わない）、PostgreSQL（データベース）である。ほかの道具は、これらに合わせて選んだ。

バージョンは 2026-12-05 時点のWeb検索で確認した（公式以外の情報を含む）。細かい版（例: 4.2.x の x）は、環境構築で固定する。

## 一覧

### バックエンド

| 区分 | 採用 | 選んだ理由 |
|---|---|---|
| 言語 | Java 25（LTS） | 長期サポート版 |
| フレームワーク | Spring Boot 4.2 | 最新の安定版で、Java 25 に対応する |
| ビルド | Maven（Maven Wrapper） | 資料が多い。Maven 本体のインストールが要らない |
| API | Spring Web MVC（REST、JSON） | Spring の標準 |
| DB操作 | Spring Data JPA（Hibernate） | 標準的な方法。入力値をSQLの文に直接つなげずに書ける（N-11） |
| 入力チェック | Bean Validation | バックエンドで入力のルールを確認する（N-12） |
| テーブル管理 | Flyway | テーブルの作成と、最初の3リストの登録を1回だけ実行できる（F-14） |

### データベース

| 区分 | 採用 | 選んだ理由 |
|---|---|---|
| データベース | PostgreSQL 18 | 19 は2026年11月に出たばかりのため、周辺の道具の対応を待つ |
| 実行方法 | Docker Desktop と Docker Compose | 設定ファイルから、同じ環境を作り直せる |

### フロントエンド

| 区分 | 採用 | 選んだ理由 |
|---|---|---|
| 言語 | TypeScript 6 | 7 は、静的チェックで使う typescript-eslint が未対応 |
| UI | React 19 | 指定の技術。Next.js は使わない |
| 開発サーバー・ビルド | Vite 8 | 要件定義で候補にしていた |
| 実行環境 | Node.js 26（LTS）、npm | npm は Node.js に付属する |
| ドラッグ＆ドロップ | dnd kit（`@dnd-kit/react`） | カードの移動とリストの並べ替えに使う（F-07、F-13）。版が 0.x で仕様が変わりやすいため、版を固定する |
| サーバーとのデータ同期 | TanStack Query と、標準の fetch | 保存に失敗したとき、画面を操作前に戻す処理を書きやすい（N-04） |
| CSS | CSS Modules | 追加のライブラリが要らない |
| 整形・静的チェック | Prettier、ESLint | 一般的な組み合わせ |

### テストと開発環境

| 区分 | 採用 | 選んだ理由 |
|---|---|---|
| バックエンドのテスト | JUnit、Spring Boot Test、Testcontainers | 本物の PostgreSQL を使ってテストできる |
| フロントエンドのテスト | Vitest、React Testing Library | Vite と相性がよい |
| 画面操作のテスト | Playwright | Chrome と Edge の両方で確認できる（N-14） |
| エディタ | VS Code（Extension Pack for Java、Spring Boot Extension Pack） | 今使っているエディタで開発できる |

## 構成

すべて自分のPCで動かす。

```mermaid
flowchart LR
    browser["ブラウザ（Chrome / Edge）"]
    vite["Vite 開発サーバー<br>React の画面"]
    api["Spring Boot<br>API"]
    db[("PostgreSQL<br>Docker コンテナ")]
    browser -->|画面を取得、/api を呼ぶ| vite
    vite -->|/api を中継| api
    api -->|SQL| db
```

## 非機能要件に関わる方針

| 方針 | 対応する要件 |
|---|---|
| Vite、Spring Boot、データベースのポートは、`127.0.0.1`（自分のPC）だけで待ち受ける | N-10 |
| `/api` へのアクセスは Vite が Spring Boot に中継する。そのため CORS（別の接続先を許可する設定）は要らない | N-10 |
| データベースのパスワードは `.env` ファイルに書き、`.env` は Git に登録しない | N-13 |

## フォルダ構成（予定）

```
backend/        Spring Boot のプロジェクト
frontend/       React のプロジェクト
compose.yaml    PostgreSQL の起動設定（作成済み。使い方は backend/README.md）
.env.example    .env の見本（.env は Git に登録しない）
docs/           ドキュメント
```

## 環境構築で入れるもの

- JDK 25
- Node.js 26
- Docker Desktop（Windows 11 Home では WSL2 を使う）
- VS Code の拡張機能（上の表の2つ）
