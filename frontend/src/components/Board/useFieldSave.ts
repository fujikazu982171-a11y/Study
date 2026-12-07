import { useRef, useState } from 'react'

// 詳細画面の入力欄1つ分の「下書き」と「保存」
export function useFieldSave(saved: string, send: (value: string) => Promise<unknown>) {
  const [draft, setDraft] = useState(saved)
  // 送信中の保存。二重に送らないために覚えておく
  const saving = useRef<Promise<boolean> | null>(null)

  // next を保存する。null は「使えない入力」。閉じてよければ true、失敗したら false を返す
  function save(next: string | null): Promise<boolean> {
    if (saving.current) return saving.current

    // 使えない入力や変更なしのときは送らず、変更前の内容に戻す
    if (next === null || next === saved) {
      setDraft(saved)
      return Promise.resolve(true)
    }

    saving.current = send(next)
      .then(
        () => {
          setDraft(next)
          return true
        },
        () => {
          setDraft(saved)
          return false
        },
      )
      .finally(() => {
        saving.current = null
      })
    return saving.current
  }

  return { draft, setDraft, save }
}
