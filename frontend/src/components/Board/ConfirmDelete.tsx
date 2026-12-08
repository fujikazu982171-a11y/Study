import type { MouseEvent } from 'react'
import styles from './ConfirmDelete.module.css'

interface Props {
  message: string
  pending: boolean
  onConfirm: () => void
  onCancel: () => void
}

// 削除する前の確認画面。Esc は、呼び出した画面で受け取る
export function ConfirmDelete({ message, pending, onConfirm, onCancel }: Props) {
  // 確認画面の余白を押しても、フォーカスが外れないようにする（外れると Esc が効かない）
  function handleMouseDown(event: MouseEvent) {
    if (!(event.target instanceof HTMLButtonElement)) event.preventDefault()
  }

  return (
    <div className={styles.overlay} onMouseDown={handleMouseDown}>
      <div className={styles.dialog} role="alertdialog" aria-modal="true" aria-label={message}>
        <p className={styles.message}>{message}</p>
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.delete}
            aria-disabled={pending}
            onClick={onConfirm}
          >
            削除
          </button>
          {/* Enter の連打で消えないように、最初は「キャンセル」を選んでおく */}
          <button
            type="button"
            className={styles.cancel}
            aria-disabled={pending}
            onClick={onCancel}
            autoFocus
          >
            キャンセル
          </button>
        </div>
      </div>
    </div>
  )
}
