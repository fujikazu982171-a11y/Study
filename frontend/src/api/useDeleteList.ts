import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteList } from './client'
import { boardQueryKey } from './useBoard'

// リストを削除する。削除できたら、ボードを取り直して画面を最新にする
export function useDeleteList(listId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => deleteList(listId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: boardQueryKey }),
  })
}
