# バックエンド

Spring Boot で作る API。使う技術は[技術選定](../docs/design/tech-stack.md)に書く。

今はひな型の段階で、データベースにはまだつながっていない。

## 必要なもの

- JDK 25（Maven のインストールは要らない）

## 使い方

PowerShell で、この `backend` フォルダに移動して実行する。

| したいこと | コマンド |
|---|---|
| 起動する | `.\mvnw.cmd spring-boot:run` |
| 停止する | 起動した画面で Ctrl + C |
| テストする | `.\mvnw.cmd test` |

起動したら、ブラウザで <http://127.0.0.1:8080/api/health> を開く。`{"status":"ok"}` と表示されれば動いている。
