-- 開発専用のテストデータ（Flyway の対象外）。何度流しても同じ状態になる。
-- 既存のデータはすべて消える。本番や大事なデータがあるDBでは流さないこと。
TRUNCATE card_labels, cards, labels, lists RESTART IDENTITY CASCADE;

INSERT INTO lists (name, position) VALUES
    ('未着手', 1),
    ('作業中', 2),
    ('完了', 3);

INSERT INTO labels (name, color) VALUES
    ('緊急', 'red'),
    ('確認待ち', 'yellow'),
    ('完了済み', 'green'),
    ('設計', 'blue');

-- 期限は実行日からの相対日（期限切れ・今日・未来を常に含む）
INSERT INTO cards (list_id, title, description, due_date, position) VALUES
    (1, '要件を確認する',        '要件定義書を読み直す。' || E'\n' || '不明点を洗い出す。', CURRENT_DATE - 3, 1),
    (1, 'DB設計をレビューする',  NULL,                      CURRENT_DATE,     2),
    (1, '画面モックを見直す',    '余白と色の調整。',        CURRENT_DATE + 7, 3),
    (2, 'APIを実装する',         'READ から着手する。',     CURRENT_DATE + 2, 1),
    (2, 'テストデータを作る',    NULL,                      NULL,             2),
    (3, '環境を構築する',        'JDK と Docker を準備。',  CURRENT_DATE - 10, 1),
    (3, 'GitHubの運用を決める',  NULL,                      NULL,             2);

-- カード1=緊急+設計（複数ラベル）、2=確認待ち、4=設計、6=完了済み、7=完了済み。3と5はラベルなし
INSERT INTO card_labels (card_id, label_id) VALUES
    (1, 1), (1, 4),
    (2, 2),
    (4, 4),
    (6, 3),
    (7, 3);
