// バックエンド backend/.../board/Dtos.java が返す JSON の形

export type LabelColor = 'red' | 'yellow' | 'blue'

/** リスト内の並べ替えの基準 */
export type SortKey = 'dueDate' | 'priority'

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
  /** 優先度。付けていなければ null */
  label: Label | null
}

export interface BoardList {
  id: number
  name: string
  position: number
  cards: Card[]
}

export interface CompleteResult {
  /** 今回を含む、これまでに完了した個数 */
  totalCompleted: number
}

export interface Board {
  lists: BoardList[]
}
