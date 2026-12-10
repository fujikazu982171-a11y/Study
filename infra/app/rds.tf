# RDS を置く区画。インターネットへの道がないので、外からは届かない。
# RDS は、2つ以上のアベイラビリティゾーンのサブネットを必要とする
resource "aws_subnet" "private" {
  for_each = {
    "ap-southeast-2a" = "10.0.11.0/24"
    "ap-southeast-2b" = "10.0.12.0/24"
  }

  vpc_id            = aws_vpc.main.id
  availability_zone = each.key
  cidr_block        = each.value

  tags = { Name = "study-private" }
}

resource "aws_db_subnet_group" "main" {
  name       = "study"
  subnet_ids = [for subnet in aws_subnet.private : subnet.id]
}

# データベースの通信の許可ルール
resource "aws_security_group" "db" {
  name        = "study-db"
  description = "Allow PostgreSQL from the app server only"
  vpc_id      = aws_vpc.main.id

  tags = { Name = "study-db" }
}

# 受信: アプリのサーバー（study-app のセキュリティグループ）からの 5432 番だけ
resource "aws_vpc_security_group_ingress_rule" "db_from_app" {
  security_group_id            = aws_security_group.db.id
  description                  = "PostgreSQL from app server"
  referenced_security_group_id = aws_security_group.app.id
  ip_protocol                  = "tcp"
  from_port                    = 5432
  to_port                      = 5432
}

# パスワードは自動で作る。ephemeral なので、state にも plan にも残らない
ephemeral "random_password" "db" {
  length  = 32
  special = false
}

locals {
  # パスワードを作り直して反映するときは、この数を増やす
  db_password_version = 1
}

# パスワードの保管場所（SSM パラメータストアの標準枠は無料）
resource "aws_ssm_parameter" "db_password" {
  name             = "/study/db/password"
  type             = "SecureString"
  value_wo         = ephemeral.random_password.db.result
  value_wo_version = local.db_password_version
}

# データベース本体。作ると、クレジットが減り始める
resource "aws_db_instance" "main" {
  identifier     = "study-db"
  engine         = "postgres"
  engine_version = "18"
  instance_class = "db.t4g.micro"

  allocated_storage = 20 # 選べる最小の大きさ
  storage_type      = "gp3"
  storage_encrypted = true

  db_name             = "study"
  username            = "study"
  password_wo         = ephemeral.random_password.db.result
  password_wo_version = local.db_password_version

  db_subnet_group_name   = aws_db_subnet_group.main.name
  vpc_security_group_ids = [aws_security_group.db.id]
  publicly_accessible    = false # 外部に公開しない
  multi_az               = false # 1台構成（2台構成は料金が約2倍）

  backup_retention_period      = 1
  performance_insights_enabled = false
  apply_immediately            = true

  # 学習用なので、削除するときに最後のバックアップを残さない（残すと料金がかかる）
  skip_final_snapshot = true
}
