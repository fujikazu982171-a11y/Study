import { useMutation, useQueryClient } from '@tanstack/react-query'
import { moveList } from './client'
import { boardQueryKey } from './useBoard'

// リストを並べ替える。成功しても失敗しても、ボードを取り直して実際の並びに合わせる
export function useMoveList() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (to: { listId: number; position: number }) => moveList(to.listId, to.position),
    onSettled: () => queryClient.invalidateQueries({ queryKey: boardQueryKey }),
  })
}
