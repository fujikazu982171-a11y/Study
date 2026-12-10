# 使う Terraform と部品（provider）の版
terraform {
  required_version = ">= 1.11"

  required_providers {
    random = {
      source  = "hashicorp/random"
      version = "~> 3.7"
    }
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

provider "aws" {
  region = "ap-southeast-2" # シドニー（このアカウントで使えるリージョン）

  # 作るものすべてに目印を付ける。管理画面で、どれがこのアプリのものか分かる
  default_tags {
    tags = {
      Project = "study"
    }
  }
}
