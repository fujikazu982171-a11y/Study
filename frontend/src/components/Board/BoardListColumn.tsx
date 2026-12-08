import { CollisionPriority } from '@dnd-kit/abstract'
import { useSortable } from '@dnd-kit/react/sortable'
import type { BoardList } from '../../api/types'
import { columnId } from '../../utils/columns'
import { AddCardForm } from './AddCardForm'
import { CardItem } from './CardItem'
import { ListDelete } from './ListDelete'
import { ListName } from './ListName'
import { ListSort } from './ListSort'
import styles from './BoardListColumn.module.css'

interface Props {
  list: BoardList
  index: number
  onOpenCard: (cardId: number) => void
  onCompleteCard: (cardId: number) => void
  dragDisabled: boolean
}

export function BoardListColumn({ list, index, onOpenCard, onCompleteCard, dragDisabled }: Props) {
  // リストは左右に並べ替えられる。つかめるのは上部（handleRef を付けた所）だけ。
  // リスト全体はカードの置き場所でもある。カードが1枚もないリストへ移動するために必要。
  // 優先度を下げて、カードの上に置いたときはカードの位置を使う
  const { ref, handleRef } = useSortable({
    id: columnId(list.id),
    index,
    type: 'column',
    accept: ['card', 'column'],
    disabled: dragDisabled,
    collisionPriority: CollisionPriority.Low,
  })

  return (
    <section ref={ref} className={styles.list} aria-label={list.name}>
      <div ref={handleRef} className={styles.header}>
        <div className={styles.name}>
          <ListName listId={list.id} name={list.name} />
        </div>
        <ListDelete listId={list.id} name={list.name} />
      </div>
      {/* カードが2枚未満のときと、ドラッグの保存中は押せない */}
      <ListSort
        listId={list.id}
        name={list.name}
        disabled={dragDisabled || list.cards.length < 2}
      />
      <ul className={styles.cards}>
        {list.cards.map((card, index) => (
          <CardItem
            key={card.id}
            card={card}
            index={index}
            group={columnId(list.id)}
            dragDisabled={dragDisabled}
            onOpen={onOpenCard}
            onComplete={onCompleteCard}
          />
        ))}
      </ul>
      <AddCardForm listId={list.id} />
    </section>
  )
}
