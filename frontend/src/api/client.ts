import type { Board } from './types'

export async function fetchBoard(): Promise<Board> {
  const response = await fetch('/api/board')
  if (!response.ok) {
    throw new Error(`GET /api/board failed: ${response.status}`)
  }
  return (await response.json()) as Board
}

export async function updateCardTitle(id: number, title: string): Promise<void> {
  const response = await fetch(`/api/cards/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title }),
  })
  if (!response.ok) {
    throw new Error(`PATCH /api/cards/${id} failed: ${response.status}`)
  }
}

export async function createCard(listId: number, title: string): Promise<void> {
  const response = await fetch(`/api/lists/${listId}/cards`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title }),
  })
  if (!response.ok) {
    throw new Error(`POST /api/lists/${listId}/cards failed: ${response.status}`)
  }
}
