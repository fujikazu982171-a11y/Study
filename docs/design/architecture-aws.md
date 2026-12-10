# インフラ構成（AWS 版アーキテクチャ概要）

[要件定義書に戻る](../requirements.md)

- 作成日: 2026-12-10

このアプリを AWS で動かすときの構成、主な設定、構築と運用の手順をまとめる。自分のPCでの構成は[アーキテクチャ概要](architecture.md)を参照。

構成は Terraform（構成をコードで書いて作る道具）で管理する。細かい設定値は変わることがあるので、**正しい値はコード（`infra/app/`）**を見る。

## 1. 前提

このアプリはスクールの課題で、使うのは自分だけ。そのため、**料金を請求されないこと**を優先し、サーバー1台の小さな構成にする。

| 条件 | 内容 |
|---|---|
| 使うプラン | AWS の Free プラン。有料プランに切り替えない限り、請求されない |
| 支払いに使うもの | クレジット |
| 期限 | 期間とクレジットに限りがある。ずっと無料ではない |
| リージョン | シドニー（`ap-southeast-2`）。このアカウントでは、東京での作成が組織のルールで拒否される |
| してはいけないこと | 有料プランへの切り替えと「高度な機能の有効化」（元に戻せない） |

## 2. インフラ構成図

```mermaid
flowchart TB
    pc["自分のPC<br>ブラウザ、Terraform、AWS CLI"]
    subgraph aws["AWS（シドニー）"]
        s3[("S3<br>デプロイ用の置き場")]
        ssm["SSM<br>操作の指示とパスワードの保管"]
        subgraph vpc["VPC"]
            subgraph public["パブリックサブネット"]
                subgraph ec2["EC2（Amazon Linux 2023）"]
                    nginx["nginx :80"]
                    api["Spring Boot :8080"]
                end
            end
            subgraph private["プライベートサブネット（2つ）"]
                rds[("RDS<br>PostgreSQL :5432")]
            end
        end
    end
    pc -->|HTTP 80、自宅の IP だけ| nginx
    nginx -->|/api を中継| api
    api -->|SQL| rds
    pc -->|ファイルを置く| s3
    s3 -->|取り出す| ec2
    pc -->|配置を指示| ssm
    ssm --> ec2
```

## 3. 主な設定

| 対象 | 設定 | 定義している場所（`infra/app/`） |
|---|---|---|
| ネットワーク | VPC、パブリックサブネット1つ、プライベートサブネット2つ、インターネットゲートウェイ | `network.tf`、`rds.tf` |
| EC2 | `t4g.small`（メモリ 2GB）、ディスク 10GB。Java と nginx を直接入れる | `ec2.tf`、`user_data.sh` |
| RDS | PostgreSQL 18、`db.t4g.micro`、ディスク 20GB、1台構成、外部に公開しない | `rds.tf` |
| EC2 の通信の許可 | 受信は、自宅の IP アドレスからの 80 番だけ | `security.tf` |
| RDS の通信の許可 | 受信は、EC2 のセキュリティグループからの 5432 番だけ | `rds.tf` |
| EC2 の権限 | SSM での操作と、デプロイ用の置き場の読み取り | `iam.tf`、`deploy.tf` |
| パスワード | 自動で作り、SSM パラメータストアに保管（state に残さない） | `rds.tf` |
| S3 | 非公開。置いたファイルは数日で消える | `deploy.tf` |

- サーバーの操作は SSM を使う。SSH の 22 番は開けない
- 通信は HTTP（暗号化なし）なので、秘密の情報は入力しない
- テーブルは、Spring Boot の起動時に Flyway が RDS に作る

### サーバー内の配置

| 場所（EC2） | 内容 |
|---|---|
| `/opt/study/app.jar` | バックエンド。`study.service` が `study` という利用者で、起動時に自動で動かす |
| `/usr/share/study/` | 画面のファイル |
| `/etc/nginx/conf.d/study.conf` | 画面を返し、`/api` を中継する設定 |
| `/etc/study/app.env` | 接続先とパスワード（管理者だけが読める。デプロイのたびに作り直す） |

## 4. フォルダ構成

```
infra/app/
  versions.tf               使う Terraform と部品の版、リージョン
  variables.tf              外から渡す値（自宅の IP アドレス）
  network.tf                VPC、サブネット、出入口
  security.tf               EC2 の通信の許可
  iam.tf                    EC2 の権限
  ec2.tf                    サーバー本体
  user_data.sh              サーバーの初回起動時に入れるソフト
  rds.tf                    データベース、接続の許可、パスワード
  deploy.tf                 デプロイ用の S3
  outputs.tf                作ったものの ID や接続先の表示
  deploy/                   サーバーに置く設定と、配置するスクリプト
  terraform.tfvars.example  terraform.tfvars の見本
scripts/deploy.ps1          ビルド、配置、停止
```

`terraform.tfvars`（自宅の IP アドレス）と `terraform.tfstate`（何を作ったかの台帳）は、Git に登録しない。**台帳は消さない。**

## 5. 環境の構築

### 初回の準備

1. AWS のアカウントを Free プランで作り、二段階認証（MFA）を設定する
2. 作業用の IAM ユーザーを作る（普段はルートユーザーを使わない）
3. AWS CLI と Terraform を入れる

   ```powershell
   winget install -e --id Amazon.AWSCLI
   winget install -e --id Hashicorp.Terraform
   ```

4. ログインする。長く使えるアクセスキーは作らず、`aws login`（一時的な鍵）を使う

   ```powershell
   aws login
   aws configure set region ap-southeast-2
   ```

5. `infra/app/terraform.tfvars.example` を `terraform.tfvars` にコピーし、自宅の IP アドレスを書く

### 作る

```powershell
terraform -chdir=infra/app init
terraform -chdir=infra/app plan    # 何が作られ、消えるかを確認する
terraform -chdir=infra/app apply
```

`plan` では、削除（destroy）と作り直し（replace）がないかを必ず見る。データベースが作り直されると、データが消える。AI に作業させる場合も、`apply` と `destroy` は内容を確認して承認してから行う。

## 6. デプロイと運用

```powershell
.\scripts\deploy.ps1        # RDS と EC2 を起動して、ビルドと配置をする
.\scripts\deploy.ps1 -Stop  # 使い終わったら停止する
```

デプロイは、自分のPCでビルドしたファイルを S3 に置き、SSM で指示して EC2 に配置させる。最後に開く URL が表示される。

| 場面 | すること |
|---|---|
| 起動し直した | URL（IP アドレス）が変わる |
| 自宅の IP アドレスが変わった | `terraform.tfvars` を直して `apply` する |
| 停止して7日たった | RDS が自動で再開するので、もう一度停止する |
| 使わなくなった | `terraform -chdir=infra/app destroy` で削除する。データも消える |

## 7. 料金（クレジットから引かれる）

| 対象 | かかるとき |
|---|---|
| EC2、パブリック IPv4 アドレス、RDS | 起動している間 |
| ディスク（EC2 と RDS） | 停止していてもかかる |
| S3 | 置いたファイルの分（ごくわずか） |

単価は変わるので、AWS Pricing Calculator と管理画面のクレジット残高で確認する。**使わないときは停止する。**

## 8. 使わないもの

| もの | 理由 |
|---|---|
| ロードバランサー（ALB）、ECS、CloudFront | 複数台に増やすための構成。1人で使うには大きすぎる |
| NAT Gateway、固定 IP（Elastic IP）、Secrets Manager | 料金が増える |
