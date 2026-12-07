// バックエンド backend/.../board/Dtos.java が返す JSON の形

export type LabelColor = 'red' | 'yellow' | 'green' | 'blue'

export interface Label {
  id: number
  name: string
  color: LabelColor
}

export interface Card {
  id: number
  listId: number
  title: string
  description: string | null
  /** yyyy-MM-dd。期限なしは null */
  dueDate: string | null
  position: number
  labels: Label[]
}

export interface BoardList {
  id: number
  name: string
  position: number
  cards: Card[]
}

export interface Board {
  lists: BoardList[]
}
