import type { Board } from './types'

export async function fetchBoard(): Promise<Board> {
  const response = await fetch('/api/board')
  if (!response.ok) {
    throw new Error(`GET /api/board failed: ${response.status}`)
  }
  return (await response.json()) as Board
}
