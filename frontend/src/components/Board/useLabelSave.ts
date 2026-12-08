import { useRef } from 'react'
import { useUpdateLabel } from '../../api/useUpdateCard'

// ラベル（優先度）は押した時点で保存する
export function useLabelSave(cardId: number) {
  const updateLabel = useUpdateLabel(cardId)
  // 送信中の保存。二重に送らないためと、画面を閉じるときに結果を待つために覚えておく
  const saving = useRef<Promise<boolean> | null>(null)

  function toggle(labelId: number, attach: boolean) {
    if (saving.current) return
    saving.current = updateLabel
      .mutateAsync({ labelId, attach })
      .then(
        () => true,
        () => false,
      )
      .finally(() => {
        saving.current = null
      })
  }

  // 送信中の保存の結果を待つ。送信中でなければ、すぐに true
  function waitForSave(): Promise<boolean> {
    return saving.current ?? Promise.resolve(true)
  }

  return { toggle, waitForSave, isPending: updateLabel.isPending, isError: updateLabel.isError }
}
