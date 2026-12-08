import { useRef, useState } from 'react'
import { useCompleteCard } from '../../api/useCompleteCard'

// 「✓ 完了」→ 確認画面 → 完了 → お祝い、の流れ
export function useCompletion() {
  const completeCard = useCompleteCard()
  // 確認画面を出しているカード。出していなければ null
  const [targetId, setTargetId] = useState<number | null>(null)
  // お祝いに出す合計の個数。お祝いをしていなければ null
  const [total, setTotal] = useState<number | null>(null)
  // 完了を送ったか。二重に送らないための目印
  const sending = useRef(false)

  function ask(cardId: number) {
    completeCard.reset() // 前回の失敗メッセージを消す
    setTargetId(cardId)
  }

  function cancel() {
    // 送った後は、取りやめられない
    if (!sending.current) setTargetId(null)
  }

  function confirm() {
    if (targetId === null || sending.current) return
    sending.current = true
    completeCard.mutate(targetId, {
      onSuccess: (result) => setTotal(result.totalCompleted),
      onSettled: () => {
        sending.current = false
        setTargetId(null)
      },
    })
  }

  return {
    targetId,
    total,
    isPending: completeCard.isPending,
    isError: completeCard.isError,
    ask,
    cancel,
    confirm,
    closeReward: () => setTotal(null),
  }
}
