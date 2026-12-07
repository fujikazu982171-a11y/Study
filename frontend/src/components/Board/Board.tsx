import { move } from '@dnd-kit/helpers'
import { DragDropProvider } from '@dnd-kit/react'
import { useState } from 'react'
import { useBoard } from '../../api/useBoard'
import { useMoveCard } from '../../api/useMoveCard'
import { applyColumns, findPlace, toColumns, type Columns } from '../../utils/columns'
import { BoardListColumn } from './BoardListColumn'
import { CardDetail } from './CardDetail'
import { sensors } from './sensors'
import styles from './Board.module.css'

export function Board() {
  const { data, isPending, isError, refetch, isFetching } = useBoard()
  // 詳細画面で開いているカード。開いていなければ null
  const [openCardId, setOpenCardId] = useState<number | null>(null)
  // ドラッグ中と保存中だけ使う仮の並び。null なら、データベースから受け取った並びを表示する
  const [preview, setPreview] = useState<Columns | null>(null)
  const moveCard = useMoveCard()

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
  const shown = preview ? applyColumns(data, preview) : data

  // ドラッグを終えたときの仮の並びを調べて、場所が変わっていれば保存する
  function finishDrag(cardId: number, columns: Columns) {
    const from = findPlace(data!, toColumns(data!), cardId)
    const to = findPlace(data!, columns, cardId)
    if (!from || !to || (from.listId === to.listId && from.position === to.position)) {
      setPreview(null)
      return
    }
    setPreview(columns)
    // 取り直しが終わってから仮の並びを捨てる。失敗した場合は、元の位置に戻る
    moveCard.mutate({ cardId, ...to }, { onSettled: () => setPreview(null) })
  }

  return (
    <DragDropProvider
      sensors={sensors}
      onDragStart={() => {
        moveCard.reset() // 失敗メッセージを消す
        setPreview(toColumns(data))
      }}
      onDragOver={(event) => setPreview((columns) => columns && move(columns, event))}
      onDragEnd={(event) => {
        const { source, canceled } = event.operation
        if (canceled || !source || !preview) {
          setPreview(null)
          return
        }
        finishDrag(Number(source.id), move(preview, event))
      }}
    >
      <div className={styles.board}>
        {moveCard.isError && (
          <p role="alert" className={styles.error}>
            保存できませんでした。
          </p>
        )}
        {shown.lists.map((list) => (
          <BoardListColumn
            key={list.id}
            list={list}
            onOpenCard={setOpenCardId}
            dragDisabled={moveCard.isPending}
          />
        ))}
        {openCard && (
          <CardDetail key={openCard.id} card={openCard} onClose={() => setOpenCardId(null)} />
        )}
      </div>
    </DragDropProvider>
  )
}
