# 通信の許可ルール。ここに書いていない受信は、すべて拒否される
resource "aws_security_group" "app" {
  name        = "study-app"
  description = "Allow HTTP from home only"
  vpc_id      = aws_vpc.main.id

  tags = { Name = "study-app" }
}

# 受信: 自宅からの 80 番だけ
resource "aws_vpc_security_group_ingress_rule" "http" {
  security_group_id = aws_security_group.app.id
  description       = "HTTP from home"
  cidr_ipv4         = var.my_ip
  ip_protocol       = "tcp"
  from_port         = 80
  to_port           = 80
}

# 送信: すべて許可（部品のダウンロードや SSM に必要）
resource "aws_vpc_security_group_egress_rule" "all" {
  security_group_id = aws_security_group.app.id
  description       = "All outbound"
  cidr_ipv4         = "0.0.0.0/0"
  ip_protocol       = "-1"
}
