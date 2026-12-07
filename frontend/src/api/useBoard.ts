import { useQuery } from '@tanstack/react-query'
import { fetchBoard } from './client'

export const boardQueryKey = ['board'] as const

export function useBoard() {
  return useQuery({ queryKey: boardQueryKey, queryFn: fetchBoard })
}
