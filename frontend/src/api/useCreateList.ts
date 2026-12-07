import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createList } from './client'
import { boardQueryKey } from './useBoard'

export function useCreateList() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (name: string) => createList(name),
    // 登録できたら、ボードを取り直して画面を最新にする
    onSuccess: () => queryClient.invalidateQueries({ queryKey: boardQueryKey }),
  })
}
