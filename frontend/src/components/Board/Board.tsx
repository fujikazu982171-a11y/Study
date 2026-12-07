import { useBoard } from '../../api/useBoard'
import { BoardListColumn } from './BoardListColumn'
import styles from './Board.module.css'

export function Board() {
  const { data, isPending, isError, refetch, isFetching } = useBoard()

  if (isPending) {
    return <p className={styles.message}>読み込み中…</p>
  }

  if (isError) {
    return (
      <div className={styles.message} role="alert">
        <p>データを読み込めませんでした。</p>
        <button
          type="button"
          className={styles.reload}
          onClick={() => refetch()}
          disabled={isFetching}
        >
          再読み込み
        </button>
      </div>
    )
  }

  return (
    <div className={styles.board}>
      {data.lists.map((list) => (
        <BoardListColumn key={list.id} list={list} />
      ))}
    </div>
  )
}
