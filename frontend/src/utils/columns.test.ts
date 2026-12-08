import { describe, expect, it } from 'vitest'
import type { Board, Card } from '../api/types'
import { applyColumns, applyListOrder, findPlace, toColumns } from './columns'

function card(id: number, listId: number): Card {
  return {
    id,
    listId,
    title: `card${id}`,
    description: null,
    dueDate: null,
    position: id,
    label: null,
  }
}

const board: Board = {
  lists: [
    { id: 1, name: '未着手', position: 1, cards: [card(1, 1), card(2, 1)] },
    { id: 2, name: '完了', position: 2, cards: [] },
  ],
}

describe('columns', () => {
  it('リストごとの並びを作る', () => {
    expect(toColumns(board)).toEqual({ 'list-1': [1, 2], 'list-2': [] })
  })

  it('仮の並びのとおりにカードを置き直し、元のボードは変えない', () => {
    const moved = applyColumns(board, { 'list-1': [2], 'list-2': [1] })

    expect(moved.lists.map((list) => list.cards.map((c) => c.id))).toEqual([[2], [1]])
    expect(board.lists[0].cards).toHaveLength(2)
  })

  it('仮の並びのとおりにリストを並べ直し、元のボードは変えない', () => {
    const moved = applyListOrder(board, ['list-2', 'list-1'])

    expect(moved.lists.map((list) => list.id)).toEqual([2, 1])
    expect(board.lists.map((list) => list.id)).toEqual([1, 2])
  })

  it('カードの移動先を、1から数えた位置で返す', () => {
    const columns = { 'list-1': [2], 'list-2': [1] }

    expect(findPlace(board, columns, 1)).toEqual({ listId: 2, position: 1 })
    expect(findPlace(board, columns, 99)).toBeNull()
  })
})
