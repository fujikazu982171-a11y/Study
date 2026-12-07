import { CollisionPriority } from '@dnd-kit/abstract'
import { useDroppable } from '@dnd-kit/react'
import type { BoardList } from '../../api/types'
import { columnId } from '../../utils/columns'
import { AddCardForm } from './AddCardForm'
import { CardItem } from './CardItem'
import { ListName } from './ListName'
import styles from './BoardListColumn.module.css'

interface Props {
  list: BoardList
  onOpenCard: (cardId: number) => void
  dragDisabled: boolean
}

export function BoardListColumn({ list, onOpenCard, dragDisabled }: Props) {
  // リスト全体も置き場所にする。カードが1枚もないリストへ移動するために必要。
  // 優先度を下げて、カードの上に置いたときはカードの位置を使う
  const { ref } = useDroppable({
    id: columnId(list.id),
    type: 'column',
    accept: 'card',
    collisionPriority: CollisionPriority.Low,
  })

  return (
    <section ref={ref} className={styles.list} aria-label={list.name}>
      <ListName listId={list.id} name={list.name} />
      <ul className={styles.cards}>
        {list.cards.map((card, index) => (
          <CardItem
            key={card.id}
            card={card}
            index={index}
            group={columnId(list.id)}
            dragDisabled={dragDisabled}
            onOpen={onOpenCard}
          />
        ))}
      </ul>
      <AddCardForm listId={list.id} />
    </section>
  )
}
