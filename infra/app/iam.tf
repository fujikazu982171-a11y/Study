# EC2 に持たせる権限。SSH を使わず、SSM Session Manager で操作できるようにする
resource "aws_iam_role" "app" {
  name = "study-app"

  # このロールを使えるのは EC2 だけ
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "ec2.amazonaws.com" }
      Action    = "sts:AssumeRole"
    }]
  })
}

resource "aws_iam_role_policy_attachment" "ssm" {
  role       = aws_iam_role.app.name
  policy_arn = "arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore"
}

# ロールを EC2 に付けるための入れ物
resource "aws_iam_instance_profile" "app" {
  name = "study-app"
  role = aws_iam_role.app.name
}
