import type { Board } from '../api/types'

// 「リストごとの、カードの id の並び」。ドラッグ中の仮の並びに使う
export type Columns = Record<string, number[]>

// カードの id と重ならないように、リストの id には前置きを付ける
export function columnId(listId: number): string {
  return `list-${listId}`
}

export function toColumns(board: Board): Columns {
  return Object.fromEntries(
    board.lists.map((list) => [columnId(list.id), list.cards.map((card) => card.id)]),
  )
}

// ボードのカードを、仮の並びのとおりに置き直す
export function applyColumns(board: Board, columns: Columns): Board {
  const cards = new Map(board.lists.flatMap((list) => list.cards).map((card) => [card.id, card]))
  return {
    lists: board.lists.map((list) => ({
      ...list,
      cards: (columns[columnId(list.id)] ?? []).flatMap((id) => cards.get(id) ?? []),
    })),
  }
}

// カードがどのリストの上から何番目にあるか（1から）。なければ null
export function findPlace(board: Board, columns: Columns, cardId: number) {
  for (const list of board.lists) {
    const index = columns[columnId(list.id)]?.indexOf(cardId) ?? -1
    if (index >= 0) return { listId: list.id, position: index + 1 }
  }
  return null
}

// リストを、仮の並び（columnId の配列）のとおりに左から並べ直す
export function applyListOrder(board: Board, order: string[]): Board {
  return {
    lists: [...board.lists].sort(
      (a, b) => order.indexOf(columnId(a.id)) - order.indexOf(columnId(b.id)),
    ),
  }
}
