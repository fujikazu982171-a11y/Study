# アーキテクチャ概要（AWS 版）

[要件定義書に戻る](../requirements.md)

- 作成日: 2026-12-10
- 状態: **デプロイ済み**（使わないときは停止する）

このアプリを AWS で動かすときの構成をまとめる。今の自分のPCでの構成は[アーキテクチャ概要](architecture.md)を参照。認証設定と作業の手順は、AWS デプロイガイド（`docs/aws-deploy-guide.md`）に書く。構成は Terraform のコード（`infra/app/`）で作る。

## 1. 前提

このアプリはスクールの課題で、使うのは自分だけ。そのため、**料金を請求されないこと**を優先し、サーバー1台の構成にする。

| 条件 | 内容 |
|---|---|
| 使うプラン | AWS の Free プラン。有料プランに切り替えない限り、請求されない |
| 支払いに使うもの | クレジット |
| 期限 | 無料で使える期間とクレジットに限りがある。ずっと無料ではない |
| リージョン | シドニー（`ap-southeast-2`）。このアカウントでは、東京での作成が組織のルールで拒否される |
| してはいけないこと | 有料プランへの切り替えと「高度な機能の有効化」（元に戻せない） |

## 2. 全体の構成

EC2（AWS の仮想サーバー）1台に Java と nginx を直接入れて動かし、データは RDS（AWS が管理するデータベース）に保存する。

```mermaid
flowchart LR
    browser["ブラウザ<br>自宅のPC"]
    subgraph ec2["EC2 1台（Amazon Linux 2023）"]
        nginx["nginx<br>画面のファイルと中継"]
        api["Spring Boot<br>Java 25"]
    end
    db[("RDS<br>PostgreSQL 18")]
    browser -->|HTTP 80| nginx
    nginx -->|/api を中継| api
    api -->|SQL| db
```

| 部品 | 役割 | 自分のPCでの相当 |
|---|---|---|
| EC2（`t4g.small`、メモリ 2GB、ディスク 10GB） | nginx と Spring Boot を動かす | 自分のPC |
| nginx | `npm run build` で作った画面を返し、`/api` を中継する | Vite 開発サーバー |
| Spring Boot | API の処理 | 同じ |
| RDS（`db.t4g.micro`、20GB） | PostgreSQL を動かし、データを保存する | Docker の PostgreSQL |

接続先は nginx だけなので、CORS の設定は要らない。

## 3. ネットワークと安全

| 項目 | 内容 |
|---|---|
| ネットワーク | VPC、EC2 用のパブリックサブネット1つ、RDS 用のプライベートサブネット2つ、インターネットゲートウェイ |
| EC2 が受け付ける通信 | 自宅の IP アドレスからの 80 番だけ（セキュリティグループ） |
| RDS が受け付ける通信 | EC2 のセキュリティグループからの 5432 番だけ |
| サーバーの操作 | SSM を使う。SSH の 22 番は開けない |
| 外に出さないもの | 8080（Spring Boot）と 5432（PostgreSQL） |

通信は HTTP（暗号化なし）なので、秘密の情報は入力しない。自宅の IP アドレスが変わったら、`infra/app/terraform.tfvars` を直して `apply` する。

## 4. 今の状態

| 項目 | 状態 |
|---|---|
| ネットワーク、セキュリティグループ、IAM ロール、EC2、RDS、受け渡し用の S3 | 作成済み |
| Java 25、nginx、PostgreSQL の接続用クライアント | インストール済み |
| nginx | 画面を返し、`/api` を Spring Boot に中継する |
| テーブル | Spring Boot の起動時に Flyway が RDS に作成 |
| アプリ | 配置済み。サーバーの起動時に自動で動く |

## 5. 費用の目安（クレジットから引かれる額）

シドニーの単価は**未確認**。AWS Pricing Calculator と、管理画面のクレジット残高で確認する。

| 対象 | かかるとき |
|---|---|
| EC2 `t4g.small` | 起動している間（いちばん大きい） |
| パブリック IPv4 アドレス | 起動している間 |
| RDS `db.t4g.micro` | 起動している間 |
| ディスク（EC2 10GB、RDS 20GB） | 停止していてもかかる |
| S3 | 置いたファイルの分（ごくわずか） |

**使わないときは EC2 と RDS を停止する**（`.\scripts\deploy.ps1 -Stop`）。停止してもデータは残るが、再開すると IP アドレスが変わる。`terraform destroy` で削除すると料金は止まり、データは消える。

## 6. デプロイの手順

自分のPCの PowerShell で、一番上のフォルダから実行する。Docker は要らない。

```powershell
.\scripts\deploy.ps1        # RDS と EC2 を起動して、ビルドと配置をする
.\scripts\deploy.ps1 -Stop  # 使い終わったら停止する
```

流れは次のとおり。

1. 自分のPCで、jar と画面のファイルをビルドする
2. 非公開の S3 バケットに置く（7日で自動的に消える）
3. SSM で EC2 に指示し、`infra/app/deploy/deploy.sh` が取り出して配置する

| 置く場所（EC2） | 内容 |
|---|---|
| `/opt/study/app.jar` | バックエンド。`study.service` が `study` という利用者で動かす |
| `/usr/share/study/` | 画面のファイル |
| `/etc/nginx/conf.d/study.conf` | nginx の設定 |
| `/etc/study/app.env` | 接続先とパスワード（管理者だけが読める。デプロイのたびに作り直す） |

停止して起動すると、IP アドレスが変わる。RDS は停止しても、7日後に自動で再開する。

## 7. 使わないことにした構成

CloudFront、S3、ALB、ECS を組み合わせて画面とアプリを動かす構成は、一般的な Web アプリでよく使われ、複数台に増やせる。ただし、1人で使うこのアプリには大きすぎ、料金も大きくなるので使わない。S3 はデプロイのファイルの受け渡しにだけ使う。
