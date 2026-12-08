import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  deleteCard,
  setCardLabel,
  updateCardDescription,
  updateCardDueDate,
  updateCardTitle,
} from './client'
import { boardQueryKey } from './useBoard'

// カードを変更・削除する。成功したら、ボードを取り直して画面を最新にする
function useCardMutation<T>(mutationFn: (value: T) => Promise<void>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: boardQueryKey }),
  })
}

export function useUpdateCard(cardId: number) {
  return useCardMutation((title: string) => updateCardTitle(cardId, title))
}

export function useUpdateDescription(cardId: number) {
  return useCardMutation((description: string | null) => updateCardDescription(cardId, description))
}

export function useUpdateLabel(cardId: number) {
  return useCardMutation(({ labelId, attach }: { labelId: number; attach: boolean }) =>
    setCardLabel(cardId, labelId, attach),
  )
}

export function useDeleteCard(cardId: number) {
  return useCardMutation<void>(() => deleteCard(cardId))
}

export function useUpdateDueDate(cardId: number) {
  return useCardMutation((dueDate: string | null) => updateCardDueDate(cardId, dueDate))
}
