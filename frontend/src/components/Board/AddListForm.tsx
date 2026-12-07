import { useState, type FormEvent, type KeyboardEvent } from 'react'
import { useCreateList } from '../../api/useCreateList'
import styles from './AddListForm.module.css'

export function AddListForm() {
  const [isOpen, setIsOpen] = useState(false)
  const [name, setName] = useState('')
  const createList = useCreateList()

  function close() {
    setIsOpen(false)
    setName('')
    createList.reset() // 失敗メッセージを消す
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    // 日本語の変換中に押したキーは、変換の操作として扱う
    if (event.nativeEvent.isComposing || event.keyCode === 229) {
      if (event.key === 'Enter') event.preventDefault()
      return
    }
    if (event.key === 'Escape' && !createList.isPending) close()
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    // 空欄や空白だけのとき、送信中のときは、何もしない
    if (name.trim() === '' || createList.isPending) return
    createList.mutate(name, { onSuccess: close })
  }

  if (!isOpen) {
    return (
      <button type="button" className={styles.open} onClick={() => setIsOpen(true)}>
        +リスト
      </button>
    )
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <input
        className={styles.input}
        aria-label="追加するリストの名前"
        value={name}
        onChange={(event) => setName(event.target.value)}
        onKeyDown={handleKeyDown}
        maxLength={50}
        autoFocus
      />
      {createList.isError && (
        <p role="alert" className={styles.error}>
          保存できませんでした。
        </p>
      )}
    </form>
  )
}
