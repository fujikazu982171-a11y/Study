import type { SortKey } from '../../api/types'
import { useSortCards } from '../../api/useSortCards'
import { SaveError } from '../SaveError/SaveError'
import styles from './ListSort.module.css'

const SORTS: { by: SortKey; text: string }[] = [
  { by: 'dueDate', text: '期限順' },
  { by: 'priority', text: '優先度順' },
]

interface Props {
  listId: number
  name: string
  disabled: boolean
}

// リスト内のカードを並べ替えるボタン
export function ListSort({ listId, name, disabled }: Props) {
  const sortCards = useSortCards(listId)

  return (
    <div className={styles.sort}>
      {SORTS.map(({ by, text }) => (
        <button
          key={by}
          type="button"
          className={styles.button}
          aria-label={`リスト『${name}』を${text}に並べ替え`}
          disabled={disabled || sortCards.isPending}
          onClick={() => sortCards.mutate(by)}
        >
          {text}
        </button>
      ))}
      {sortCards.isError && <SaveError className={styles.error} />}
    </div>
  )
}
