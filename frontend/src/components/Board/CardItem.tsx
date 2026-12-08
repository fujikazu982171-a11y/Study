import { useSortable } from '@dnd-kit/react/sortable'
import type { Card } from '../../api/types'
import { formatDue, isOverdue } from '../../utils/date'
import styles from './CardItem.module.css'

interface Props {
  card: Card
  index: number
  group: string
  dragDisabled: boolean
  onOpen: (cardId: number) => void
  onComplete: (cardId: number) => void
}

// 文字は React が自動でエスケープして表示する（N-09）
export function CardItem({ card, index, group, dragDisabled, onOpen, onComplete }: Props) {
  const { ref } = useSortable({
    id: card.id,
    index,
    group,
    type: 'card',
    accept: 'card',
    disabled: dragDisabled,
  })
  const overdue = card.dueDate !== null && isOverdue(card.dueDate)

  return (
    // カードのどこを押しても開く。タイトルをボタンにして、キーボードでも開けるようにする
    <li ref={ref} className={styles.card} onClick={() => onOpen(card.id)}>
      {card.label && (
        <span
          className={`${styles.label} ${styles[card.label.color]}`}
          role="img"
          title={`優先度: ${card.label.name}`}
          aria-label={`優先度: ${card.label.name}`}
        />
      )}
      <button type="button" className={styles.title}>
        {card.title}
      </button>
      <div className={styles.footer}>
        {card.dueDate !== null && (
          <span className={overdue ? `${styles.due} ${styles.overdue}` : styles.due}>
            {formatDue(card.dueDate)}
            {overdue && <span className={styles.srOnly}>（期限切れ）</span>}
          </span>
        )}
        {/* data-no-drag でドラッグにせず、stopPropagation で詳細画面が開かないようにする */}
        <button
          type="button"
          className={styles.complete}
          aria-label={`「${card.title}」を完了`}
          data-no-drag
          onClick={(event) => {
            event.stopPropagation()
            onComplete(card.id)
          }}
        >
          ✓ 完了
        </button>
      </div>
    </li>
  )
}
