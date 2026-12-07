import { useMutation, useQueryClient } from '@tanstack/react-query'
import { moveCard } from './client'
import { boardQueryKey } from './useBoard'

// カードを移動する。成功しても失敗しても、ボードを取り直して実際の並びに合わせる
export function useMoveCard() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (to: { cardId: number; listId: number; position: number }) =>
      moveCard(to.cardId, to.listId, to.position),
    onSettled: () => queryClient.invalidateQueries({ queryKey: boardQueryKey }),
  })
}
