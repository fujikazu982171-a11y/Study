# Claude Code 運用ルール（厳守）

このリポジトリで作業する Claude Code は、以下を例外なく守ること。

## 1. Issue 駆動
- 作業（ファイル編集）を始める前に、対応する Issue を必ず作成または特定する。Issue がなければ `gh issue create` で登録する。
- Issue には目的と受入条件を書く。テンプレート（`.github/ISSUE_TEMPLATE/`）に従う。
- 小さな修正でも Issue なしで着手しない。

## 2. ブランチ
- 命名: `<種別>/<issue番号>-<英語slug>`（例: `feat/12-add-login`、`fix/15-db-connection`、`docs/8-update-requirements`）
- 種別: `feat` / `fix` / `docs` / `chore` / `refactor` / `test`
- 必ず最新の `origin/main` から作成する（`git fetch origin && git switch -c <名前> origin/main`）。
- 1 ブランチ = 1 Issue。別件の変更を混ぜない。
- 編集前に現在のブランチを確認し、`main` 上なら先にブランチを切る。

## 3. main の保護
- `main` へ直接コミット・直接 push しない。force push（`--force`）も禁止。
- 変更は必ず Pull Request 経由で取り込む。GitHub 側でも保護ルールで強制している。

## 4. コミット・PR
- コミットメッセージは日本語、1 コミット 1 目的。
- PR 本文に `Closes #<issue番号>` を入れ、PR テンプレートの項目を埋める。
- PR のマージは Claude が勝手に行わない。ユーザーの確認を得る。マージ後のブランチは削除される。
- `.env` や秘密情報はコミットしない。`git add` はファイルを明示して行う（`git add -A` / `.` は避ける）。

## 5. 迷ったとき
- ルールと依頼が衝突する場合は、作業を止めてユーザーに確認する。
