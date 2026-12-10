#!/bin/bash
# EC2 の初回起動時に実行される。結果は /var/log/cloud-init-output.log に残る
set -euxo pipefail

# バックエンド（Spring Boot）を動かす Java
dnf install -y java-25-amazon-corretto-headless

# 画面のファイルを返し、/api を中継する
dnf install -y nginx
systemctl enable --now nginx

# RDS に接続して確認する道具（データベースは RDS を使う）
dnf install -y postgresql18

# アプリの配置は、デプロイのときに行う
