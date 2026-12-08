import type { UseMutationResult } from '@tanstack/react-query'
import { useState, type FormEvent, type KeyboardEvent } from 'react'
import { isComposing } from '../../utils/keyboard'
import { SaveError } from '../SaveError/SaveError'

interface Props {
  buttonText: string
  inputLabel: string
  maxLength: number
  create: UseMutationResult<void, Error, string>
  /** open、form、input、error の見た目 */
  classNames: CSSModuleClasses
}

// 「+○○」を押すと入力欄になり、Enter で登録、Esc で取りやめる（カードとリストの追加で使う）
export function InlineAddForm({ buttonText, inputLabel, maxLength, create, classNames }: Props) {
  const [isOpen, setIsOpen] = useState(false)
  const [text, setText] = useState('')

  function close() {
    setIsOpen(false)
    setText('')
    create.reset() // 失敗メッセージを消す
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (isComposing(event)) {
      if (event.key === 'Enter') event.preventDefault()
      return
    }
    if (event.key === 'Escape' && !create.isPending) close()
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    // 空欄や空白だけのとき、送信中のときは、何もしない
    if (text.trim() === '' || create.isPending) return
    create.mutate(text, { onSuccess: close })
  }

  if (!isOpen) {
    return (
      <button type="button" className={classNames.open} onClick={() => setIsOpen(true)}>
        {buttonText}
      </button>
    )
  }

  return (
    <form className={classNames.form} onSubmit={handleSubmit}>
      <input
        className={classNames.input}
        aria-label={inputLabel}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={handleKeyDown}
        maxLength={maxLength}
        autoFocus
      />
      {create.isError && <SaveError className={classNames.error} />}
    </form>
  )
}
