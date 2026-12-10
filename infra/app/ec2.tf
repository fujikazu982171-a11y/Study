# 最新の Amazon Linux 2023（ARM 用）のイメージの ID を、AWS から取得する
data "aws_ssm_parameter" "al2023" {
  name = "/aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-arm64"
}

# アプリを動かすサーバー。作ると、クレジットが減り始める
resource "aws_instance" "app" {
  ami                    = data.aws_ssm_parameter.al2023.value
  instance_type          = "t4g.small" # メモリ 2GB
  subnet_id              = aws_subnet.public.id
  vpc_security_group_ids = [aws_security_group.app.id]
  iam_instance_profile   = aws_iam_instance_profile.app.name

  # 初回の起動時に1回だけ実行される
  user_data = file("${path.module}/user_data.sh")

  # CPU を使いすぎても追加の料金がかからない設定にする（代わりに遅くなる）
  credit_specification {
    cpu_credits = "standard"
  }

  # サーバーの情報を読み取るときに、確認用の鍵（トークン）を必須にする
  metadata_options {
    http_tokens = "required"
  }

  root_block_device {
    volume_size = 10
    volume_type = "gp3"
    encrypted   = true
  }

  tags = { Name = "study-app" }

  lifecycle {
    # 新しいイメージが出ても、サーバーを作り直さない（作り直すとデータが消える）
    ignore_changes = [ami]
  }

  # インターネットに出られる状態になってから作る（起動時のインストールに必要）
  depends_on = [
    aws_route_table_association.public,
    aws_vpc_security_group_egress_rule.all,
    aws_iam_role_policy_attachment.ssm,
  ]
}
