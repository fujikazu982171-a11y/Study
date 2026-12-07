import { useRef, useState, type KeyboardEvent, type MouseEvent } from 'react'
import type { Card } from '../../api/types'
import { useUpdateCard } from '../../api/useUpdateCard'
import styles from './CardDetail.module.css'

interface Props {
  card: Card
  onClose: () => void
}

export function CardDetail({ card, onClose }: Props) {
  const [title, setTitle] = useState(card.title)
  const updateCard = useUpdateCard(card.id)
  // 送信中の保存。二重に送らないために覚えておく
  const saving = useRef<Promise<boolean> | null>(null)

  // 保存する。閉じてよければ true、失敗したら false を返す
  function save(): Promise<boolean> {
    if (saving.current) return saving.current

    const next = title.trim()
    // 空欄や変更なしのときは送らず、変更前の内容に戻す
    if (next === '' || next === card.title) {
      setTitle(card.title)
      return Promise.resolve(true)
    }

    saving.current = updateCard
      .mutateAsync(next)
      .then(
        () => {
          setTitle(next)
          return true
        },
        () => {
          setTitle(card.title)
          return false
        },
      )
      .finally(() => {
        saving.current = null
      })
    return saving.current
  }

  async function close() {
    if (await save()) onClose()
  }

  function handleKeyDown(event: KeyboardEvent) {
    // 日本語の変換中に押したキーは、変換の操作として扱う
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    if (event.key === 'Escape') void close()
  }

  // 「×」や画面の外側を押したときは、先に「欄から外れる」が起きないようにして、
  // 保存と閉じる処理を close の1か所で行う
  function handleCloseMouseDown(event: MouseEvent) {
    event.preventDefault()
  }

  function handleOverlayMouseDown(event: MouseEvent) {
    if (event.target !== event.currentTarget) return
    event.preventDefault()
    void close()
  }

  return (
    <div className={styles.overlay} onMouseDown={handleOverlayMouseDown}>
      {/* tabIndex があると、余白を押した後でも Esc が効く */}
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-label="カード詳細"
        tabIndex={-1}
        onKeyDown={handleKeyDown}
      >
        <div className={styles.row}>
          <input
            className={styles.input}
            aria-label="タイトル"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            onBlur={() => void save()}
            readOnly={updateCard.isPending}
            maxLength={100}
            autoFocus
          />
          <button
            type="button"
            className={styles.close}
            aria-label="閉じる"
            onMouseDown={handleCloseMouseDown}
            onClick={() => void close()}
          >
            ×
          </button>
        </div>
        {updateCard.isError && (
          <p role="alert" className={styles.error}>
            保存できませんでした。
          </p>
        )}
      </div>
    </div>
  )
}
