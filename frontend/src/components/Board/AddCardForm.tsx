import { useState, type FormEvent, type KeyboardEvent } from 'react'
import { useCreateCard } from '../../api/useCreateCard'
import styles from './AddCardForm.module.css'

interface Props {
  listId: number
}

export function AddCardForm({ listId }: Props) {
  const [isOpen, setIsOpen] = useState(false)
  const [title, setTitle] = useState('')
  const createCard = useCreateCard(listId)

  function close() {
    setIsOpen(false)
    setTitle('')
    createCard.reset() // 失敗メッセージを消す
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    // 日本語の変換中に押したキーは、変換の操作として扱う
    if (event.nativeEvent.isComposing || event.keyCode === 229) {
      if (event.key === 'Enter') event.preventDefault()
      return
    }
    if (event.key === 'Escape' && !createCard.isPending) close()
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    // 空欄や空白だけのとき、送信中のときは、何もしない
    if (title.trim() === '' || createCard.isPending) return
    createCard.mutate(title, { onSuccess: close })
  }

  if (!isOpen) {
    return (
      <button type="button" className={styles.open} onClick={() => setIsOpen(true)}>
        +カード
      </button>
    )
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <input
        className={styles.input}
        aria-label="カードのタイトル"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={handleKeyDown}
        maxLength={100}
        autoFocus
      />
      {createCard.isError && (
        <p role="alert" className={styles.error}>
          保存できませんでした。
        </p>
      )}
    </form>
  )
}
