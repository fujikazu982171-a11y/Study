import { useRef, type KeyboardEvent, type MouseEvent } from 'react'
import { isComposing } from '../../utils/keyboard'
import { Modal } from '../Modal/Modal'
import styles from './ConfirmDelete.module.css'

interface Props {
  message: string
  /** 実行するボタンの文字。指定しなければ「削除」 */
  confirmLabel?: string
  /** 実行するボタンの色。指定しなければ、削除の赤 */
  confirmTone?: 'delete' | 'complete'
  /** 開いたときに選んでおくボタン（Enter で押される）。指定しなければ「キャンセル」 */
  initialChoice?: 'confirm' | 'cancel'
  pending: boolean
  onConfirm: () => void
  onCancel: () => void
}

// 削除（と、カードが消える完了）の前の確認画面。Esc は「キャンセル」と同じ扱いにする
export function ConfirmDelete({
  message,
  confirmLabel = '削除',
  confirmTone = 'delete',
  initialChoice = 'cancel',
  pending,
  onConfirm,
  onCancel,
}: Props) {
  const confirmButton = useRef<HTMLButtonElement>(null)
  // 削除は、Enter の連打で消えないように、最初は「キャンセル」を選んでおく
  const cancelButton = useRef<HTMLButtonElement>(null)

  // 確認画面の余白を押しても、フォーカスが外れないようにする（外れると Esc が効かない）
  function handleMouseDown(event: MouseEvent) {
    if (!(event.target instanceof HTMLButtonElement)) event.preventDefault()
  }

  function handleKeyDown(event: KeyboardEvent) {
    // 前の画面から Enter を押しっぱなしにしても、ボタンが押されないようにする
    if (event.key === 'Enter' && event.repeat) {
      event.preventDefault()
      return
    }
    if (isComposing(event) || event.key !== 'Escape') return
    // 後ろの画面（カード詳細画面）まで閉じないように、ここで止める
    event.preventDefault()
    event.stopPropagation()
    onCancel()
  }

  return (
    <Modal
      className={styles.overlay}
      initialFocus={initialChoice === 'confirm' ? confirmButton : cancelButton}
      role="alertdialog"
      aria-label={message}
      onMouseDown={handleMouseDown}
      onKeyDown={handleKeyDown}
    >
      <div className={styles.dialog}>
        <p className={styles.message}>{message}</p>
        <div className={styles.actions}>
          <button
            ref={confirmButton}
            type="button"
            className={styles[confirmTone]}
            aria-disabled={pending}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
          <button
            ref={cancelButton}
            type="button"
            className={styles.cancel}
            aria-disabled={pending}
            onClick={onCancel}
          >
            キャンセル
          </button>
        </div>
      </div>
    </Modal>
  )
}
