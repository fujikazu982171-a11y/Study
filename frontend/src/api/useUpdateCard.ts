import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateCardTitle } from './client'
import { boardQueryKey } from './useBoard'

export function useUpdateCard(cardId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (title: string) => updateCardTitle(cardId, title),
    // 変更できたら、ボードを取り直して画面を最新にする
    onSuccess: () => queryClient.invalidateQueries({ queryKey: boardQueryKey }),
  })
}
