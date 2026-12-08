import type { Board, Label } from './types'

export async function fetchLabels(): Promise<Label[]> {
  const response = await fetch('/api/labels')
  if (!response.ok) {
    throw new Error(`GET /api/labels failed: ${response.status}`)
  }
  return (await response.json()) as Label[]
}

// attach が true なら付ける、false なら外す
export async function setCardLabel(id: number, labelId: number, attach: boolean): Promise<void> {
  const method = attach ? 'PUT' : 'DELETE'
  const response = await fetch(`/api/cards/${id}/labels/${labelId}`, { method })
  if (!response.ok) {
    throw new Error(`${method} /api/cards/${id}/labels/${labelId} failed: ${response.status}`)
  }
}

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

// dueDate は "2026-12-10" の形。null は期限の解除
export async function updateCardDueDate(id: number, dueDate: string | null): Promise<void> {
  const response = await fetch(`/api/cards/${id}/due-date`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ dueDate }),
  })
  if (!response.ok) {
    throw new Error(`PUT /api/cards/${id}/due-date failed: ${response.status}`)
  }
}

// null は「説明なし」
export async function updateCardDescription(id: number, description: string | null): Promise<void> {
  const response = await fetch(`/api/cards/${id}/description`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ description }),
  })
  if (!response.ok) {
    throw new Error(`PUT /api/cards/${id}/description failed: ${response.status}`)
  }
}

export async function deleteCard(id: number): Promise<void> {
  const response = await fetch(`/api/cards/${id}`, { method: 'DELETE' })
  if (!response.ok) {
    throw new Error(`DELETE /api/cards/${id} failed: ${response.status}`)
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

export async function createList(name: string): Promise<void> {
  const response = await fetch('/api/lists', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  })
  if (!response.ok) {
    throw new Error(`POST /api/lists failed: ${response.status}`)
  }
}

export async function updateListName(id: number, name: string): Promise<void> {
  const response = await fetch(`/api/lists/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  })
  if (!response.ok) {
    throw new Error(`PATCH /api/lists/${id} failed: ${response.status}`)
  }
}

// position は、移動先のリストで上から何番目か（1から）
export async function moveCard(id: number, listId: number, position: number): Promise<void> {
  const response = await fetch(`/api/cards/${id}/position`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ listId, position }),
  })
  if (!response.ok) {
    throw new Error(`PUT /api/cards/${id}/position failed: ${response.status}`)
  }
}

// position は左から何番目か（1から）
export async function moveList(id: number, position: number): Promise<void> {
  const response = await fetch(`/api/lists/${id}/position`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ position }),
  })
  if (!response.ok) {
    throw new Error(`PUT /api/lists/${id}/position failed: ${response.status}`)
  }
}
