import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createCard } from './client'
import { boardQueryKey } from './useBoard'

export function useCreateCard(listId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (title: string) => createCard(listId, title),
    // 登録できたら、ボードを取り直して画面を最新にする
    onSuccess: () => queryClient.invalidateQueries({ queryKey: boardQueryKey }),
  })
}
