-- 完了の記録。カードを完了すると1行増える。行の数が、これまでに完了した個数になる
CREATE TABLE completions (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    completed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
