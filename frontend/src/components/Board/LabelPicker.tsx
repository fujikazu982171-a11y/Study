import type { Card } from '../../api/types'
import { useLabels } from '../../api/useLabels'
import styles from './CardDetail.module.css'

interface Props {
  card: Card
  pending: boolean
  onToggle: (labelId: number, attach: boolean) => void
}

// 優先度のボタン。付いているかは、ボードから受け取ったカードで判断する
export function LabelPicker({ card, pending, onToggle }: Props) {
  const labels = useLabels()

  return (
    <div className={styles.field} role="group" aria-label="優先度">
      優先度
      {labels.data?.map((label) => {
        const attached = card.label?.id === label.id
        return (
          <button
            key={label.id}
            type="button"
            className={`${styles.label} ${styles[label.color]}`}
            aria-pressed={attached}
            // disabled にするとフォーカスが外れて Esc が効かなくなるので、aria-disabled にする
            aria-disabled={pending}
            onClick={() => onToggle(label.id, !attached)}
          >
            {attached && <span aria-hidden="true">✓ </span>}
            {label.name}
          </button>
        )
      })}
      {labels.isError && <span role="alert">データを読み込めませんでした。</span>}
    </div>
  )
}
