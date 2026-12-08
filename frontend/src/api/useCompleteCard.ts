import { useMutation, useQueryClient } from '@tanstack/react-query'
import { completeCard } from './client'
import { boardQueryKey } from './useBoard'

// カードを完了する。成功しても失敗しても、ボードを取り直して実際の内容に合わせる
export function useCompleteCard() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: completeCard,
    onSettled: () => queryClient.invalidateQueries({ queryKey: boardQueryKey }),
  })
}
