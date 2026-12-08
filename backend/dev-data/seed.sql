-- 開発専用のテストデータ（Flyway の対象外）。何度流しても同じ状態になる。
-- 既存のデータはすべて消える。本番や大事なデータがあるDBでは流さないこと。
TRUNCATE cards, labels, lists RESTART IDENTITY CASCADE;

INSERT INTO lists (name, position) VALUES
    ('未着手', 1),
    ('作業中', 2),
    ('完了', 3);

INSERT INTO labels (name, color) VALUES
    ('高', 'red'),
    ('中', 'yellow'),
    ('低', 'blue');

-- 期限は実行日からの相対日（期限切れ・今日・未来を常に含む）
INSERT INTO cards (list_id, title, description, due_date, position) VALUES
    (1, '要件を確認する',        '要件定義書を読み直す。' || E'\n' || '不明点を洗い出す。', CURRENT_DATE - 3, 1),
    (1, 'DB設計をレビューする',  NULL,                      CURRENT_DATE,     2),
    (1, '画面モックを見直す',    '余白と色の調整。',        CURRENT_DATE + 7, 3),
    (2, 'APIを実装する',         'READ から着手する。',     CURRENT_DATE + 2, 1),
    (2, 'テストデータを作る',    NULL,                      NULL,             2),
    (3, '環境を構築する',        'JDK と Docker を準備。',  CURRENT_DATE - 10, 1),
    (3, 'GitHubの運用を決める',  NULL,                      NULL,             2);

-- 優先度は1枚に1つ。カード1=高(1)、2=中(2)、4=低(3)。ほかは優先度なし
UPDATE cards SET label_id = 1 WHERE id = 1;
UPDATE cards SET label_id = 2 WHERE id = 2;
UPDATE cards SET label_id = 3 WHERE id = 4;
