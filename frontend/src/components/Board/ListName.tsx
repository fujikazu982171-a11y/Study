import { useRef, useState, type KeyboardEvent } from 'react'
import { useUpdateList } from '../../api/useUpdateList'
import styles from './ListName.module.css'

interface Props {
  listId: number
  name: string
}

export function ListName({ listId, name }: Props) {
  // null は、書き換え中ではない状態
  const [draft, setDraft] = useState<string | null>(null)
  // 保存や取りやめが済んだあとに、もう一度保存しないための目印。
  // 入力欄が消えるときにも「欄から外れる」が起きることがある
  const editing = useRef(false)
  const updateList = useUpdateList(listId)

  function start() {
    updateList.reset() // 失敗メッセージを消す
    editing.current = true
    setDraft(name)
  }

  function cancel() {
    editing.current = false
    setDraft(null)
  }

  function save() {
    if (!editing.current || draft === null) return
    const next = draft.trim()
    // 空欄や変更なしのときは送らず、変更前の名前に戻す
    if (next === '' || next === name) {
      cancel()
      return
    }
    editing.current = false
    // 成功しても失敗しても入力欄を閉じる。失敗なら、変更前の名前が表示される
    updateList.mutate(next, { onSettled: () => setDraft(null) })
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    // 日本語の変換中に押したキーは、変換の操作として扱う
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    if (event.key === 'Enter') save()
    if (event.key === 'Escape' && editing.current) cancel()
  }

  return (
    <>
      <h2 className={styles.heading}>
        {draft === null ? (
          <button type="button" className={styles.name} onClick={start}>
            {name}
          </button>
        ) : (
          <input
            className={styles.input}
            aria-label="リスト名"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={save}
            onFocus={(event) => event.target.select()}
            readOnly={updateList.isPending}
            maxLength={50}
            autoFocus
          />
        )}
      </h2>
      {updateList.isError && (
        <p role="alert" className={styles.error}>
          保存できませんでした。
        </p>
      )}
    </>
  )
}
