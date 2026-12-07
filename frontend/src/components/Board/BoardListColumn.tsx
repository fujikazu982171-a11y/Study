import type { BoardList } from '../../api/types'
import { AddCardForm } from './AddCardForm'
import { CardItem } from './CardItem'
import { ListName } from './ListName'
import styles from './BoardListColumn.module.css'

interface Props {
  list: BoardList
  onOpenCard: (cardId: number) => void
}

export function BoardListColumn({ list, onOpenCard }: Props) {
  return (
    <section className={styles.list} aria-label={list.name}>
      <ListName listId={list.id} name={list.name} />
      <ul className={styles.cards}>
        {list.cards.map((card) => (
          <CardItem key={card.id} card={card} onOpen={onOpenCard} />
        ))}
      </ul>
      <AddCardForm listId={list.id} />
    </section>
  )
}
