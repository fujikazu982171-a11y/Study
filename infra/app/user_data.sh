#!/bin/bash
# EC2 の初回起動時に実行される。結果は /var/log/cloud-init-output.log に残る
set -euxo pipefail

# バックエンド（Spring Boot）を動かす Java
dnf install -y java-25-amazon-corretto-headless

# 画面のファイルを返し、/api を中継する
dnf install -y nginx
systemctl enable --now nginx

# データベース（自分のPCと同じ 18）
dnf install -y postgresql18-server

# アプリの配置と、データベースの初期化・起動は、デプロイのときに行う
