-- F-14: データベースを最初に作ったときだけ、3つのリストを登録する
INSERT INTO lists (name, position) VALUES
    ('未着手', 1),
    ('作業中', 2),
    ('完了', 3);
