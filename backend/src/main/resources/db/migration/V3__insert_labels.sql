-- F-10: ラベルは赤・黄・緑・青の4色で固定。まだ1件もないデータベースにだけ登録する
INSERT INTO labels (name, color)
SELECT v.name, v.color
FROM (VALUES (1, '赤', 'red'), (2, '黄', 'yellow'), (3, '緑', 'green'), (4, '青', 'blue')) AS v (ord, name, color)
WHERE NOT EXISTS (SELECT 1 FROM labels)
ORDER BY v.ord;
