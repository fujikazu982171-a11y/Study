# アーキテクチャ概要（AWS 版・案）

[要件定義書に戻る](../requirements.md)

- 作成日: 2026-12-10
- 状態: **案**（まだ AWS には作っていない）

このアプリを AWS で動かすときの構成をまとめる。今の自分のPCでの構成は[アーキテクチャ概要](architecture.md)を参照。認証設定と作業の手順は、AWS デプロイガイド（`docs/aws-deploy-guide.md`）に書く。

## 1. 全体の構成

```mermaid
flowchart LR
    browser["ブラウザ"]
    cf["CloudFront<br>利用者の入口"]
    s3[("S3<br>画面のファイル")]
    alb["ALB"]
    ecs["ECS（Fargate）<br>Spring Boot"]
    rds[("RDS<br>PostgreSQL")]
    browser -->|HTTPS| cf
    cf -->|画面| s3
    cf -->|/api/*| alb
    alb --> ecs
    ecs -->|SQL| rds
```

入口は CloudFront の1つだけなので、自分のPCの構成と同じく CORS の設定は要らない。

## 2. 各サービスの役割

| サービス | 役割 | 自分のPCでの相当 |
|---|---|---|
| CloudFront | 利用者の入口。URL を見て、S3 か ALB に振り分ける | Vite の `/api` 中継 |
| S3 | `npm run build` で作った画面のファイルを置く | Vite（画面を渡す役割） |
| ALB | 依頼をコンテナに渡し、コンテナが動いているかを確認する | なし |
| ECS（Fargate） | Spring Boot のコンテナを動かす。台数は1つ | `start-dev.ps1` で起動した Spring Boot |
| ECR | バックエンドの Docker イメージを保管する | なし |
| RDS | PostgreSQL を動かす | Docker の PostgreSQL |
| Secrets Manager | データベースのパスワードを保管する | `.env` |
| CloudWatch Logs | Spring Boot のログを保管する | ターミナルの表示 |

Vite 開発サーバーは AWS では使わない。

## 3. 通信の流れ

| 順番 | 流れ |
|---|---|
| 画面を開く | ブラウザ → CloudFront → S3 から画面のファイルを返す |
| データを読み書きする | ブラウザ → CloudFront → ALB → Spring Boot → RDS |

画面のファイルを受け取った後、React はブラウザの中で動き、`/api` を呼ぶ。S3 は React を実行しない。

## 4. ネットワーク

VPC（AWS 内の自分専用ネットワーク）を、外とつながる区画と、つながらない区画に分ける。

```mermaid
flowchart TB
    cf["CloudFront"]
    subgraph vpc["VPC"]
        subgraph public["パブリックサブネット（インターネットとつながる）"]
            alb["ALB"]
            ecs["ECS"]
        end
        subgraph private["プライベートサブネット（外から届かない）"]
            rds[("RDS")]
        end
    end
    cf --> alb
    alb -->|8080| ecs
    ecs -->|5432| rds
```

- ALB と RDS を作るには、2つ以上のアベイラビリティゾーン（同じ地域の別々のデータセンター群）にサブネットが必要
- ECS をパブリックサブネットに置くのは、NAT Gateway（料金が高い）を使わずに、ECR などへ接続するため。接続はセキュリティグループで制限する

セキュリティグループ（通信の許可ルール）は次のようにする。

| 対象 | 受け付ける通信 |
|---|---|
| ALB | CloudFront からだけ |
| ECS | ALB からの 8080 だけ |
| RDS | ECS からの 5432 だけ |

## 5. 安全のための対策

このアプリにはログイン機能がないため、使える人を接続元で制限する。

| 対策 | 内容 |
|---|---|
| 接続元の制限 | CloudFront で、自宅の IP アドレスだけを通す（CloudFront Functions か AWS WAF） |
| ALB への直接アクセスを防ぐ | CloudFront の IP アドレスだけを許可し、CloudFront が付ける秘密のヘッダーも確認する |
| 画面のファイル | S3 は公開せず、CloudFront だけが読めるようにする（OAC） |
| パスワード | Secrets Manager に保管し、ECS の起動時に環境変数として渡す |

独自ドメインと証明書を用意しない場合、CloudFront から ALB の区間は HTTP（暗号化なし）になる。

## 6. アプリ側の変更

| 変更 | 内容 |
|---|---|
| Dockerfile | バックエンド用に追加する |
| 待ち受け | 環境変数 `SERVER_ADDRESS=0.0.0.0` で、コンテナの外から届くようにする。ポートは 8080 のまま |
| 接続先 | 環境変数 `DB_URL`、`DB_USER`、`DB_PASSWORD` で渡す（今の設定のまま使える） |
| 動作の確認 | ALB は `/actuator/health` を使う。データベースの接続も含むので、RDS が止まると異常になる |
| テーブル | 今と同じく、起動時に Flyway が作る |
| 要件 | [N-10](../requirements/non-functional.md)（自分のPCからだけ接続できる）を書き換える |

## 7. まだ決めていないこと

- 接続元の制限を、CloudFront Functions と AWS WAF のどちらで行うか
- 独自ドメインを使うか
- 使わないときに削除する場合、データを残すか（`terraform destroy` で RDS の中身は消える）
- 費用。ガイドの概算は月60〜80ドル程度だが、未検証。作る前に AWS Pricing Calculator で確認する
