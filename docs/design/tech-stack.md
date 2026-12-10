# 技術選定

[要件定義書に戻る](../requirements.md)

- 作成日: 2026-12-05

指定された技術は、Java と Spring Boot（バックエンド）、React（フロントエンド。Next.js は使わない）、PostgreSQL（データベース）である。ほかの道具は、これらに合わせて選んだ。

バージョンは 2026-12-05 時点のWeb検索で確認した（公式以外の情報を含む）。環境構築で固定した細かい版は、[確定したバージョン](#確定したバージョン)に書く。

## 一覧

### バックエンド

| 区分 | 採用 | 選んだ理由 |
|---|---|---|
| 言語 | Java 25（LTS） | 長期サポート版 |
| フレームワーク | Spring Boot 4.2 | 最新の安定版で、Java 25 に対応する |
| ビルド | Maven（Maven Wrapper） | 資料が多い。Maven 本体のインストールが要らない |
| API | Spring Web MVC（REST、JSON） | Spring の標準 |
| 動作の確認 | Spring Boot Actuator | `/actuator/health` で、アプリとデータベースの状態を確認できる |
| DB操作 | Spring Data JPA（Hibernate） | 標準的な方法。入力値をSQLの文に直接つなげずに書ける（N-11） |
| 入力チェック | Bean Validation | バックエンドで入力のルールを確認する（N-12） |
| テーブル管理 | Flyway | テーブルの作成と、最初の3リストの登録を1回だけ実行できる（F-14） |
| 静的チェック | Checkstyle、SpotBugs | 書き方の決まりと、バグになりやすい書き方を `mvnw verify` で確認する |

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
| 整形・静的チェック | Prettier、ESLint（typescript-eslint の型を使うルール、React Hooks、React Refresh、TanStack Query、Testing Library、jest-dom の追加ルール） | 一般的な組み合わせ。`eslint-plugin-jsx-a11y` は ESLint 10 に未対応のため入れていない（2026-12-08） |

### テストと開発環境

| 区分 | 採用 | 選んだ理由 |
|---|---|---|
| バックエンドのテスト | JUnit、Spring Boot Test、Testcontainers | 本物の PostgreSQL を使ってテストできる |
| フロントエンドのテスト | Vitest、React Testing Library | Vite と相性がよい |
| 画面操作のテスト | Playwright（未導入） | Chrome と Edge の両方で確認できる（N-14） |
| エディタ | VS Code（Extension Pack for Java、Spring Boot Extension Pack） | 今使っているエディタで開発できる |

### インフラ（AWS）

| 区分 | 採用 | 選んだ理由 |
|---|---|---|
| サーバー | EC2（Amazon Linux 2023）1台 | 料金を抑えられる。講座の内容に合わせた |
| Web サーバー | nginx | 画面のファイルを返し、`/api` を中継する |
| データベース | RDS for PostgreSQL | 講座の内容。EC2 からだけ接続する |
| 構成の管理 | Terraform | 同じ環境を作り直せる。作る前に差分を確認できる |
| サーバーの操作 | SSM、AWS CLI | SSH の鍵とポートが要らない |

## 確定したバージョン

環境構築（2026-12-07）で実際に入った版。バックエンドは [backend/pom.xml](../../backend/pom.xml)、フロントエンドは [frontend/package-lock.json](../../frontend/package-lock.json)、データベースは [compose.yaml](../../compose.yaml) で固定している。

### バックエンド

| 区分 | バージョン | 固定している場所・補足 |
|---|---|---|
| JDK | 25（実行確認: OpenJDK 25.0.5.1） | `pom.xml` の `java.version` |
| Spring Boot | 4.2.0 | `pom.xml` の親プロジェクト |
| Maven | 3.10.2（Maven Wrapper 3.3.4 が取得） | `.mvn/wrapper/maven-wrapper.properties` |
| Hibernate ORM | 7.4.15.Final | Spring Boot が選ぶ版 |
| Flyway | 12.11.0 | Spring Boot が選ぶ版 |
| PostgreSQL JDBC ドライバー | 42.7.14 | Spring Boot が選ぶ版 |
| Testcontainers | 2.0.5 | Spring Boot が選ぶ版 |
| maven-checkstyle-plugin（Checkstyle） | 3.6.0（14.5.0） | `pom.xml` |
| spotbugs-maven-plugin | 4.10.5.0 | `pom.xml` |

### データベース

| 区分 | バージョン | 固定している場所・補足 |
|---|---|---|
| PostgreSQL | 18（実行確認: 18.7） | `compose.yaml` の `image: postgres:18` |
| Docker | 29.10.1（Docker Desktop） | 実行確認した版 |

### フロントエンド

| 区分 | バージョン | 固定している場所・補足 |
|---|---|---|
| Node.js | 26.14.0（npm 11.21.3） | 実行確認した版 |
| TypeScript | 6.0.3 | `package.json`（`^` なしで固定） |
| React、React DOM | 19.3.1 | `package-lock.json` |
| Vite | 8.4.1 | 同上 |
| @vitejs/plugin-react | 6.3.1 | 同上 |
| TanStack Query | 5.108.6 | 同上 |
| ESLint | 10.16.0 | 同上 |
| typescript-eslint | 8.74.0 | 同上 |
| @tanstack/eslint-plugin-query | 5.108.6 | 同上 |
| eslint-plugin-testing-library | 7.16.3 | 同上 |
| eslint-plugin-jest-dom | 5.12.0 | 同上 |
| eslint-plugin-react-hooks | 7.1.1 | 同上 |
| eslint-plugin-react-refresh | 0.5.8 | 同上 |
| Prettier | 3.10.2 | 同上 |
| Vitest | 5.1.2 | 同上 |
| React Testing Library | 16.3.3 | 同上 |
| @testing-library/user-event | 14.6.14 | 同上 |
| @testing-library/jest-dom | 8.0.0 | 同上 |
| jsdom | 31.0.1 | 同上 |

`package.json` の `^` は「同じ大きな版の範囲で新しくしてよい」の意味。実際に入る版は `package-lock.json` が決めるので、同じ版を入れ直すには `npm ci` を使う。

dnd kit（`@dnd-kit/react`、`@dnd-kit/dom`、`@dnd-kit/abstract`、`@dnd-kit/helpers`）は 0.5.3 を `package.json` で `^` なしで固定する。

まだ入れていないもの（Playwright）は、導入するときにここへ追記する。

## 構成

開発は、すべて自分のPCで動かす。AWS で動かす場合の構成は[インフラ構成](architecture-aws.md)に書く。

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

## フォルダ構成

```
backend/        Spring Boot のプロジェクト
frontend/       React のプロジェクト
compose.yaml    PostgreSQL の起動設定（使い方は backend/README.md）
.env.example    .env の見本（.env は Git に登録しない）
docs/           ドキュメント
mock/           画面モック
infra/          AWS の構成（Terraform）
scripts/        開発サーバーの起動と、AWS へのデプロイのスクリプト
.github/        Issue と Pull Request のテンプレート
.claude/        Claude Code の設定（hook、スキル）
```

## 環境構築で入れるもの

- JDK 25
- Node.js 26
- Docker Desktop（Windows 11 Home では WSL2 を使う）
- VS Code の拡張機能（上の表の2つ）
