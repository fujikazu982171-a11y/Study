# Trello風タスク管理アプリ

Trello風のタスク管理アプリを作りながら、システム開発の流れ（要件定義 → 設計 → 実装 → テスト）と、Webアプリの技術を学ぶためのプロジェクト。スクールの課題として、自分1人で使う前提で作っている。自分のPCで動かすほか、AWS にデプロイして自宅から使える。

## 何ができるアプリか

- 「未着手」「作業中」「完了」のようなリストに、タスクをカードとして並べる
- リストとカードの追加・編集・削除
- ドラッグ＆ドロップで、カードの移動とリストの並べ替え
- ボタン1つで、リスト内のカードを期限順・優先度順に並べ替え
- カードに期限（期限切れは赤で表示）、優先度のラベル（高＝赤、中＝黄、低＝青）、説明を付ける
- カードの「✓ 完了」で、タスクを完了する。動物の絵文字とほめる言葉が出て、10個ごとには豪華な演出になる
- データはデータベースに保存され、ブラウザを閉じても、バックエンドを再起動しても残る

ログイン、複数ボード、スマートフォン対応などは対象外。詳しくは[要件定義書](docs/requirements.md)の「3. スコープ」を参照。

## 現在の進み具合

| 工程 | 状態 |
|---|---|
| 要件定義 | 一通り完成（[要件定義書](docs/requirements.md)は 1.11 版、確認中） |
| 設計 | 技術選定の文書まで完成。画面・API・テーブルの設計書は未作成（実装した API は [backend/README.md](backend/README.md)、テーブルは[データ要件](docs/requirements/data.md)にまとめている） |
| 画面モック | 完成（[mock/](mock/README.md)） |
| バックエンド | 読み取りAPI、リストとカードの追加、カードのタイトル・期限・説明・ラベルの更新、リスト名の更新、カードの移動、リストの並べ替え、カードとリストの削除、リスト内の期限順・優先度順の並べ替え、カードの完了まで |
| フロントエンド | ボード画面の表示、リストとカードの追加、カード詳細画面でのタイトル・期限・説明・ラベルの編集、リスト名の編集、カードとリストのドラッグ＆ドロップ、カードとリストの削除、リスト内の期限順・優先度順の並べ替え、カードの完了とお祝いの表示まで |
| テスト | 自動テストと静的チェックあり。画面操作の自動テスト（Playwright）は未導入 |
| インフラ（AWS） | Terraform で EC2 と RDS を作り、デプロイするところまで（[インフラ構成](docs/design/architecture-aws.md)） |

## 使う技術

| 部分 | 技術 |
|---|---|
| バックエンド | Java 25、Spring Boot 4.2、Maven、Spring Data JPA、Flyway |
| フロントエンド | React 19、TypeScript 6、Vite 8、TanStack Query |
| データベース | PostgreSQL 18（自分のPCでは Docker、AWS では RDS） |
| インフラ | AWS（EC2、RDS）、nginx、Terraform |
| テスト | JUnit と Testcontainers、Vitest と React Testing Library |

選んだ理由と、実際に入っているバージョンは[技術選定](docs/design/tech-stack.md)に書いてある。

```mermaid
flowchart LR
    browser["ブラウザ<br>Chrome / Edge"]
    vite["Vite 開発サーバー<br>127.0.0.1:5173"]
    api["Spring Boot<br>127.0.0.1:8080"]
    db[("PostgreSQL<br>127.0.0.1:5432")]
    browser --> vite
    vite -->|/api を中継| api
    api --> db
```

## ドキュメント

詳しい内容は `docs/` にある。まず[要件定義書](docs/requirements.md)を読むと、全体がわかる。

| ドキュメント | 内容 |
|---|---|
| [要件定義書](docs/requirements.md) | 目的、スコープ、決定事項、今後の工程 |
| [ユースケース](docs/requirements/use-cases.md) | 利用の流れ 6 件（UC-01〜UC-06） |
| [機能要件](docs/requirements/functions.md) | 機能 16 件（F-01〜F-16）と入力のルール |
| [画面要件](docs/requirements/screens.md) | ボード画面とカード詳細画面の構成、画面操作 |
| [データ要件](docs/requirements/data.md) | データの関係（ER図）、データ項目、テーブル |
| [非機能要件](docs/requirements/non-functional.md) | 速さ、安全性などの品質の決まり（N-01〜N-15） |
| [用語集](docs/requirements/glossary.md) | このアプリの用語と、開発の用語 |
| [技術選定](docs/design/tech-stack.md) | 使う技術、バージョン、構成、フォルダ構成 |
| [アーキテクチャ概要](docs/design/architecture.md) | 全体の構成、各部分の役割、データの流れ |
| [インフラ構成（AWS）](docs/design/architecture-aws.md) | 構成図、主な設定、環境の構築、デプロイと運用、料金 |

## フォルダ構成

```
backend/        Spring Boot のプロジェクト（API）。使い方は backend/README.md
frontend/       React のプロジェクト（画面）。使い方は frontend/README.md
mock/           画面モック（本番のコードには流用しない）
docs/           要件定義と設計のドキュメント
infra/          AWS の構成（Terraform）。説明は docs/design/architecture-aws.md
scripts/        開発サーバーの起動と、AWS へのデプロイのスクリプト
compose.yaml    PostgreSQL の起動設定
.env.example    .env の見本（.env は Git に登録しない）
.github/        Issue と Pull Request のテンプレート
.claude/        Claude Code の設定（hook、スキル）
CLAUDE.md       Claude Code の運用ルール
```

## 動かし方

### 必要なもの

- JDK 25（Maven は `mvnw` が取得するので、入れなくてよい）
- Node.js 26（npm は付属）
- Docker Desktop（Windows 11 Home では WSL2 を使う）

### 手順

PowerShell で、プロジェクトの一番上のフォルダから実行する。

1. 初回だけ、設定ファイルを用意する。パスワードは好きな値に変えてよい。

   ```powershell
   Copy-Item .env.example .env
   ```

2. データベースを起動する。

   ```powershell
   docker compose up -d
   ```

3. 初回だけ、フロントエンドの部品を入れる。

   ```powershell
   cd frontend
   npm install
   cd ..
   ```

4. バックエンド（8080）とフロントエンド（5173）を起動する。

   ```powershell
   .\scripts\start-dev.ps1
   ```

5. ブラウザ（Chrome または Edge）で <http://127.0.0.1:5173> を開く。

最初は 3 つのリストだけで、カードは 1 枚もない。動作確認用のデータを入れる方法は、[backend/README.md](backend/README.md) の「テストデータの投入」にある。

### ポートについて

バックエンドは **8080**、フロントエンドは **5173** で動かす。フロントエンドは `/api` を 8080 に中継するため、別のポートでは動かない。ポートがほかのプロセスに使われているときは、`scripts/start-dev.ps1` が使っているプロセスを止めてから起動する（データベースの 5432 は止めない）。止めるだけなら `.\scripts\start-dev.ps1 -StopOnly`。

### テスト

| 対象 | 場所 | コマンド |
|---|---|---|
| バックエンドのテストと静的チェック | `backend` | `.\mvnw.cmd verify`（Docker が動いている必要がある） |
| フロントエンドのテストと静的チェック | `frontend` | `npm run check` |

Claude Code では、スキル `quality-check`（`.claude/skills/quality-check/SKILL.md`）で、チェックとドキュメントとの照合をまとめて行える。

そのほかのコマンドは、[backend/README.md](backend/README.md) と [frontend/README.md](frontend/README.md) にある。

## AWS で動かす

自宅の IP アドレスからだけ接続できる形で、AWS（シドニー）の EC2 1台と RDS で動かす。

```mermaid
flowchart LR
    browser["ブラウザ<br>自宅のPC"]
    subgraph ec2["EC2"]
        nginx["nginx :80"]
        api["Spring Boot :8080"]
    end
    db[("RDS<br>PostgreSQL")]
    browser -->|HTTP| nginx
    nginx -->|/api を中継| api
    api --> db
```

初回の準備と環境の作り方は、[インフラ構成](docs/design/architecture-aws.md)にある。環境を作った後は、次で操作する。

```powershell
.\scripts\deploy.ps1        # 起動して、ビルドと配置をする
.\scripts\deploy.ps1 -Stop  # 使い終わったら停止する
```

起動している間は AWS のクレジットが減るので、使い終わったら停止する。

## 開発の進め方

このリポジトリでは、次のルールで開発する（詳しくは [CLAUDE.md](CLAUDE.md)）。

1. 作業の前に、Issue を作る（目的と受入条件を書く）
2. `origin/main` から、`<種別>/<issue番号>-<英語slug>` の名前でブランチを作る（例: `docs/14-readme-and-versions`）
3. 1 コミット 1 目的で、日本語のメッセージでコミットする
4. Pull Request を作り、本文に `Closes #<issue番号>` を入れる
5. 確認してからマージする。`main` に直接コミット・push しない

## 注意

- データは暗号化しないため、パスワードなどの秘密の情報は入力しない
- `.env` には秘密の情報が入るので、Git に登録しない
- 1つのタブで使う。複数のタブで同時に編集した場合の動きは保証しない
