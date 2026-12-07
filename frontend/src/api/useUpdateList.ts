import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateListName } from './client'
import { boardQueryKey } from './useBoard'

// リスト名を変える。変更できたら、ボードを取り直して画面を最新にする
export function useUpdateList(listId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (name: string) => updateListName(listId, name),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: boardQueryKey }),
  })
}
