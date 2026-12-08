-- ラベルは1枚に1つなので、中間テーブルをやめて cards に label_id を持たせる

ALTER TABLE cards ADD COLUMN label_id BIGINT REFERENCES labels (id) ON DELETE SET NULL;

-- 今の結び付きを引き継ぐ（V4 で、1枚につき1件になっている）
UPDATE cards c SET label_id = cl.label_id FROM card_labels cl WHERE cl.card_id = c.id;

DROP TABLE card_labels;

CREATE INDEX idx_cards_label_id ON cards (label_id);
