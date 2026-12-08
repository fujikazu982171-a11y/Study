import { useMutation, useQueryClient } from '@tanstack/react-query'
import { sortCards } from './client'
import type { SortKey } from './types'
import { boardQueryKey } from './useBoard'

// リスト内のカードを並べ替える。成功しても失敗しても、ボードを取り直して実際の並びに合わせる
export function useSortCards(listId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (by: SortKey) => sortCards(listId, by),
    onSettled: () => queryClient.invalidateQueries({ queryKey: boardQueryKey }),
  })
}
