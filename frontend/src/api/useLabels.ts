import { useQuery } from '@tanstack/react-query'
import { fetchLabels } from './client'

export const labelsQueryKey = ['labels'] as const

export function useLabels() {
  // ラベル（優先度）は3つで固定なので、一度受け取ったら取り直さない
  return useQuery({ queryKey: labelsQueryKey, queryFn: fetchLabels, staleTime: Infinity })
}
