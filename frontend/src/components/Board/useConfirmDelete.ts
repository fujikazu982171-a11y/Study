import type { UseMutationResult } from '@tanstack/react-query'
import { useRef, useState } from 'react'

// 「削除」→ 確認画面 → 削除、の流れ（カードとリストの削除で使う）
export function useConfirmDelete(
  remove: UseMutationResult<void, Error, void>,
  onDeleted?: () => void,
) {
  // 削除の確認画面を出しているか
  const [confirming, setConfirming] = useState(false)
  // 削除を送ったか。二重に送らないための目印
  const deleting = useRef(false)

  function open() {
    remove.reset() // 前回の失敗メッセージを消す
    setConfirming(true)
  }

  function cancel() {
    // 削除を送った後は、取りやめられない
    if (!deleting.current) setConfirming(false)
  }

  function confirm() {
    if (deleting.current) return
    deleting.current = true
    // 取り直しで対象が消えると画面の部品も消えるので、mutate の onSuccess ではなく then で受ける
    // 成功した後は送り直さないので、印を戻すのは失敗したときだけ
    void remove.mutateAsync().then(onDeleted, () => {
      deleting.current = false
      setConfirming(false)
    })
  }

  return { confirming, open, cancel, confirm }
}
