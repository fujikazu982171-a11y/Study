#!/bin/bash
# EC2 の中で実行する。S3 に置いたファイルを取り出して配置し、アプリを再起動する
# 使い方: deploy.sh <バケット名> <RDS の接続先> <リージョン>
set -euo pipefail

bucket=$1
db_host=$2
region=$3
work=$(cd "$(dirname "$0")" && pwd)

# アプリを動かす専用の利用者（ログインはできない）
id study > /dev/null 2>&1 || useradd --system --no-create-home --shell /sbin/nologin study

# 接続の設定。パスワードを含むので、管理者だけが読める形で作る
password=$(aws ssm get-parameter --region "$region" --name /study/db/password \
  --with-decryption --query Parameter.Value --output text)
mkdir -p /etc/study
(
  umask 077
  printf 'DB_URL=jdbc:postgresql://%s:5432/study?sslmode=require\nDB_USER=study\nDB_PASSWORD=%s\n' \
    "$db_host" "$password" > /etc/study/app.env
)

# バックエンド
install -d /opt/study
install -m 644 "$work/app.jar" /opt/study/app.jar
install -m 644 "$work/study.service" /etc/systemd/system/study.service

# フロントエンド
rm -rf /usr/share/study
install -d -m 755 /usr/share/study
tar -xzf "$work/dist.tar.gz" -C /usr/share/study --no-same-owner
chmod -R a+rX /usr/share/study
install -m 644 "$work/nginx.conf" /etc/nginx/conf.d/study.conf

systemctl daemon-reload
systemctl enable study nginx
systemctl restart study
nginx -t
systemctl restart nginx

echo '--- バックエンド'
for _ in $(seq 1 60); do
  curl -sf http://127.0.0.1:8080/actuator/health > /dev/null && break
  sleep 3
done
if ! curl -sf http://127.0.0.1:8080/actuator/health > /dev/null; then
  journalctl -u study -n 30 --no-pager
  exit 1
fi
curl -s http://127.0.0.1:8080/actuator/health
echo

echo '--- フロントエンド（nginx 経由）'
curl -sf http://127.0.0.1/ | grep -o '<title>.*</title>'
curl -sf http://127.0.0.1/api/board
echo
free -h
