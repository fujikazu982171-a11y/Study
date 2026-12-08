import type { Board, CompleteResult, Label, SortKey } from './types'

// 通信の共通部分。成功（2xx）でなければ、例外にする
async function request(url: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(url, init)
  if (!response.ok) {
    throw new Error(`${init?.method ?? 'GET'} ${url} failed: ${response.status}`)
  }
  return response
}

async function get<T>(url: string): Promise<T> {
  const response = await request(url)
  return (await response.json()) as T
}

// 変更する依頼。body があれば JSON にして送る
async function send(method: string, url: string, body?: unknown): Promise<void> {
  const init: RequestInit =
    body === undefined
      ? { method }
      : { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
  await request(url, init)
}

export const fetchBoard = () => get<Board>('/api/board')

export const fetchLabels = () => get<Label[]>('/api/labels')

export const createList = (name: string) => send('POST', '/api/lists', { name })

export const updateListName = (id: number, name: string) =>
  send('PATCH', `/api/lists/${id}`, { name })

// position は左から何番目か（1から）
export const moveList = (id: number, position: number) =>
  send('PUT', `/api/lists/${id}/position`, { position })

export const createCard = (listId: number, title: string) =>
  send('POST', `/api/lists/${listId}/cards`, { title })

export const updateCardTitle = (id: number, title: string) =>
  send('PATCH', `/api/cards/${id}`, { title })

// dueDate は "2026-12-10" の形。null は期限の解除
export const updateCardDueDate = (id: number, dueDate: string | null) =>
  send('PUT', `/api/cards/${id}/due-date`, { dueDate })

// null は「説明なし」
export const updateCardDescription = (id: number, description: string | null) =>
  send('PUT', `/api/cards/${id}/description`, { description })

// position は、移動先のリストで上から何番目か（1から）
export const moveCard = (id: number, listId: number, position: number) =>
  send('PUT', `/api/cards/${id}/position`, { listId, position })

// リスト内のカードを、by の順に並べ替える
export const sortCards = (listId: number, by: SortKey) =>
  send('PUT', `/api/lists/${listId}/card-order`, { by })

// カードを完了する（削除して、完了の個数を1つ増やす）。返るのは、これまでの合計
export async function completeCard(id: number): Promise<CompleteResult> {
  const response = await request(`/api/cards/${id}/complete`, { method: 'POST' })
  return (await response.json()) as CompleteResult
}

export const deleteCard = (id: number) => send('DELETE', `/api/cards/${id}`)

// attach が true なら付ける、false なら外す
export const setCardLabel = (id: number, labelId: number, attach: boolean) =>
  send(attach ? 'PUT' : 'DELETE', `/api/cards/${id}/labels/${labelId}`)

// 中のカードも一緒に削除される
export const deleteList = (id: number) => send('DELETE', `/api/lists/${id}`)
