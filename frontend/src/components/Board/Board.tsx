import { useState } from 'react'
import { useBoard } from '../../api/useBoard'
import { BoardListColumn } from './BoardListColumn'
import { CardDetail } from './CardDetail'
import styles from './Board.module.css'

export function Board() {
  const { data, isPending, isError, refetch, isFetching } = useBoard()
  // 詳細画面で開いているカード。開いていなければ null
  const [openCardId, setOpenCardId] = useState<number | null>(null)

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

  // id だけを覚えて中身はボードのデータから探すので、取り直した後も最新になる
  const openCard = data.lists.flatMap((list) => list.cards).find((card) => card.id === openCardId)

  return (
    <div className={styles.board}>
      {data.lists.map((list) => (
        <BoardListColumn key={list.id} list={list} onOpenCard={setOpenCardId} />
      ))}
      {openCard && (
        <CardDetail key={openCard.id} card={openCard} onClose={() => setOpenCardId(null)} />
      )}
    </div>
  )
}
