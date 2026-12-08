import { move } from '@dnd-kit/helpers'
import { DragDropProvider } from '@dnd-kit/react'
import { useState } from 'react'
import { useBoard } from '../../api/useBoard'
import { useMoveCard } from '../../api/useMoveCard'
import { useMoveList } from '../../api/useMoveList'
import {
  applyColumns,
  applyListOrder,
  columnId,
  findPlace,
  toColumns,
  type Columns,
} from '../../utils/columns'
import { SaveError } from '../SaveError/SaveError'
import { AddListForm } from './AddListForm'
import { BoardListColumn } from './BoardListColumn'
import { CardDetail } from './CardDetail'
import { ConfirmDelete } from './ConfirmDelete'
import { Reward } from './Reward'
import { sensors } from './sensors'
import { useCompletion } from './useCompletion'
import styles from './Board.module.css'

export function Board() {
  const { data, isPending, isLoadingError, refetch, isFetching } = useBoard()
  // 詳細画面で開いているカード。開いていなければ null
  const [openCardId, setOpenCardId] = useState<number | null>(null)
  // ドラッグ中と保存中だけ使う仮の並び。null なら、データベースから受け取った並びを表示する
  const [preview, setPreview] = useState<Columns | null>(null)
  const moveCard = useMoveCard()
  // リストを並べ替えて保存している間の仮の並び
  const [listOrder, setListOrder] = useState<string[] | null>(null)
  const moveList = useMoveList()
  const completion = useCompletion()

  if (isPending) {
    return <p className={styles.message}>読み込み中…</p>
  }

  // 一度表示した後の取り直しの失敗では、画面を差し替えない。操作の失敗は「保存できませんでした。」で伝える
  if (isLoadingError) {
    return (
      <div className={styles.message} role="alert">
        <p>データを読み込めませんでした。</p>
        <button
          type="button"
          className={styles.reload}
          onClick={() => void refetch()}
          disabled={isFetching}
        >
          再読み込み
        </button>
      </div>
    )
  }

  // id だけを覚えて中身はボードのデータから探すので、取り直した後も最新になる
  const openCard = data.lists.flatMap((list) => list.cards).find((card) => card.id === openCardId)
  const completingCard = data.lists
    .flatMap((list) => list.cards)
    .find((card) => card.id === completion.targetId)
  const withCards = preview ? applyColumns(data, preview) : data
  const shown = listOrder ? applyListOrder(withCards, listOrder) : withCards

  // ドラッグを終えたときの仮の並びを調べて、場所が変わっていれば保存する
  const finishDrag = (cardId: number, columns: Columns) => {
    const from = findPlace(data, toColumns(data), cardId)
    const to = findPlace(data, columns, cardId)
    if (!from || !to || (from.listId === to.listId && from.position === to.position)) {
      setPreview(null)
      return
    }
    setPreview(columns)
    // 取り直しが終わってから仮の並びを捨てる。失敗した場合は、元の位置に戻る
    moveCard.mutate({ cardId, ...to }, { onSettled: () => setPreview(null) })
  }

  // 離したリストの位置が変わっていれば保存する
  const finishListDrag = (id: string, order: string[]) => {
    const from = data.lists.findIndex((list) => columnId(list.id) === id)
    const to = order.indexOf(id)
    if (from < 0 || to < 0 || from === to) return
    setListOrder(order)
    moveList.mutate(
      { listId: data.lists[from].id, position: to + 1 },
      { onSettled: () => setListOrder(null) },
    )
  }

  return (
    <DragDropProvider
      sensors={sensors}
      onDragStart={(event) => {
        // 失敗メッセージを消す
        moveCard.reset()
        moveList.reset()
        if (event.operation.source?.type === 'card') setPreview(toColumns(data))
      }}
      // リストの並べ替え中の見た目は、dnd kit が動かす。ここではカードの仮の並びだけを更新する
      onDragOver={(event) => setPreview((columns) => columns && move(columns, event))}
      onDragEnd={(event) => {
        const { source, canceled } = event.operation
        if (source?.type === 'column') {
          if (!canceled) {
            const order = data.lists.map((list) => columnId(list.id))
            finishListDrag(String(source.id), move(order, event))
          }
          return
        }
        if (canceled || !source || !preview) {
          setPreview(null)
          return
        }
        finishDrag(Number(source.id), move(preview, event))
      }}
    >
      <div className={styles.board}>
        {(moveCard.isError || moveList.isError || completion.isError) && (
          <SaveError className={styles.error} />
        )}
        {shown.lists.map((list, index) => (
          <BoardListColumn
            key={list.id}
            list={list}
            index={index}
            onOpenCard={setOpenCardId}
            onCompleteCard={completion.ask}
            dragDisabled={moveCard.isPending || moveList.isPending}
          />
        ))}
        <AddListForm />
        {openCard && (
          <CardDetail key={openCard.id} card={openCard} onClose={() => setOpenCardId(null)} />
        )}
        {completingCard && (
          <ConfirmDelete
            message={`カード『${completingCard.title}』を完了にしますか？完了したカードは削除され、元に戻せません。`}
            confirmLabel="完了"
            confirmTone="complete"
            initialChoice="confirm"
            pending={completion.isPending}
            onConfirm={completion.confirm}
            onCancel={completion.cancel}
          />
        )}
        {completion.total !== null && (
          <Reward total={completion.total} onClose={completion.closeReward} />
        )}
      </div>
    </DragDropProvider>
  )
}
