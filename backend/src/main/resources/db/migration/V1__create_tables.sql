-- ボードは1つだけなので、ボードのテーブルは作らない（リストの並び順 = ボードの並び順）

CREATE TABLE lists (
    id       BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name     VARCHAR(50) NOT NULL,
    position INTEGER     NOT NULL
);

CREATE TABLE cards (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    -- リストを削除すると、中のカードも削除する
    list_id     BIGINT       NOT NULL REFERENCES lists (id) ON DELETE CASCADE,
    title       VARCHAR(100) NOT NULL,
    description VARCHAR(1000),
    due_date    DATE,
    position    INTEGER      NOT NULL
);

CREATE INDEX idx_cards_list_id ON cards (list_id);

CREATE TABLE labels (
    id    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name  VARCHAR(50) NOT NULL,
    color VARCHAR(10) NOT NULL CHECK (color IN ('red', 'yellow', 'green', 'blue'))
);

-- カードとラベルの多対多。カードを削除すると結び付きだけ消え、ラベルは残る
CREATE TABLE card_labels (
    card_id  BIGINT NOT NULL REFERENCES cards (id) ON DELETE CASCADE,
    label_id BIGINT NOT NULL REFERENCES labels (id) ON DELETE CASCADE,
    PRIMARY KEY (card_id, label_id)
);

CREATE INDEX idx_card_labels_label_id ON card_labels (label_id);
