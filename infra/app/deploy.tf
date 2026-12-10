# デプロイのファイルを、自分のPCから EC2 に渡すための置き場
resource "aws_s3_bucket" "deploy" {
  bucket_prefix = "study-deploy-"
  force_destroy = true # terraform destroy のとき、中のファイルごと削除する
}

# 外部に公開しない
resource "aws_s3_bucket_public_access_block" "deploy" {
  bucket                  = aws_s3_bucket.deploy.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# 置いたファイルは7日で消す（料金がたまらないように）
resource "aws_s3_bucket_lifecycle_configuration" "deploy" {
  bucket = aws_s3_bucket.deploy.id

  rule {
    id     = "expire"
    status = "Enabled"

    filter {}

    expiration {
      days = 7
    }
  }
}

# EC2 には、この置き場のファイルを読む権限だけを付ける
resource "aws_iam_role_policy" "deploy_read" {
  name = "study-deploy-read"
  role = aws_iam_role.app.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = "s3:GetObject"
      Resource = "${aws_s3_bucket.deploy.arn}/*"
    }]
  })
}
