-- F-10: ラベルを優先度にする（高=赤、中=黄、低=青）。1枚のカードに付けられるのは1つ

-- 緑は使わない。カードとの結び付きも一緒に消える（ON DELETE CASCADE）
DELETE FROM labels WHERE color = 'green';

-- 複数付いているカードは、優先度がいちばん高いものだけを残す（ID は 赤、黄、青の順に小さい）
DELETE FROM card_labels c
WHERE c.label_id > (SELECT MIN(o.label_id) FROM card_labels o WHERE o.card_id = c.card_id);

UPDATE labels SET name = CASE color WHEN 'red' THEN '高' WHEN 'yellow' THEN '中' ELSE '低' END;

ALTER TABLE labels DROP CONSTRAINT labels_color_check;
ALTER TABLE labels ADD CONSTRAINT labels_color_check CHECK (color IN ('red', 'yellow', 'blue'));

ALTER TABLE card_labels ADD CONSTRAINT uq_card_labels_card_id UNIQUE (card_id);
