import type { Card } from '../../api/types'
import { formatDue, isOverdue } from '../../utils/date'
import styles from './CardItem.module.css'

interface Props {
  card: Card
}

// 文字は React が自動でエスケープして表示する（N-09）
export function CardItem({ card }: Props) {
  const overdue = card.dueDate !== null && isOverdue(card.dueDate)

  return (
    <li className={styles.card}>
      {card.labels.length > 0 && (
        <ul className={styles.labels} aria-label="ラベル">
          {card.labels.map((label) => (
            <li
              key={label.id}
              className={`${styles.label} ${styles[label.color]}`}
              title={label.name}
              aria-label={label.name}
            />
          ))}
        </ul>
      )}
      <div className={styles.title}>{card.title}</div>
      {card.dueDate !== null && (
        <span className={overdue ? `${styles.due} ${styles.overdue}` : styles.due}>
          {formatDue(card.dueDate)}
          {overdue && <span className={styles.srOnly}>（期限切れ）</span>}
        </span>
      )}
    </li>
  )
}
