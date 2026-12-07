import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Board as BoardData } from '../../api/types'
import { toDateString } from '../../utils/date'
import { Board } from './Board'

function daysFromToday(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return toDateString(d)
}

const boardData: BoardData = {
  lists: [
    {
      id: 1,
      name: '未着手',
      position: 1,
      cards: [
        {
          id: 1,
          listId: 1,
          title: '期限切れのカード',
          description: null,
          dueDate: daysFromToday(-3),
          position: 1,
          labels: [
            { id: 1, name: '緊急', color: 'red' },
            { id: 4, name: '設計', color: 'blue' },
          ],
        },
        {
          id: 2,
          listId: 1,
          title: '今日が期限のカード',
          description: null,
          dueDate: daysFromToday(0),
          position: 2,
          labels: [],
        },
      ],
    },
    {
      id: 2,
      name: '作業中',
      position: 2,
      cards: [
        {
          id: 3,
          listId: 2,
          title: '<b>期限なし</b>のカード',
          description: null,
          dueDate: null,
          position: 1,
          labels: [],
        },
      ],
    },
    { id: 3, name: '完了', position: 3, cards: [] },
  ],
}

function mockFetch(...responses: Array<Response | Error>) {
  const fn = vi.fn()
  for (const r of responses) {
    if (r instanceof Error) fn.mockRejectedValueOnce(r)
    else fn.mockResolvedValueOnce(r)
  }
  vi.stubGlobal('fetch', fn)
  return fn
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status })
}

function renderBoard() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <Board />
    </QueryClientProvider>,
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Board', () => {
  it('読み込み中の表示のあと、リストとカードを表示する', async () => {
    mockFetch(json(boardData))
    renderBoard()

    expect(screen.getByText('読み込み中…')).toBeInTheDocument()

    const todo = await screen.findByRole('region', { name: '未着手' })
    expect(within(todo).getAllByRole('listitem')).toBeTruthy()
    expect(within(todo).getByText('期限切れのカード')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: '作業中' })).toBeInTheDocument()
    // カードがないリストも表示する
    expect(screen.getByRole('region', { name: '完了' })).toBeInTheDocument()
  })

  it('リストを並び順どおりに表示する', async () => {
    mockFetch(json(boardData))
    renderBoard()
    await screen.findByRole('region', { name: '未着手' })
    const names = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(names).toEqual(['未着手', '作業中', '完了'])
  })

  it('ラベルの色を名前つきで表示する', async () => {
    mockFetch(json(boardData))
    renderBoard()
    await screen.findByRole('region', { name: '未着手' })
    expect(screen.getByLabelText('緊急')).toBeInTheDocument()
    expect(screen.getByLabelText('設計')).toBeInTheDocument()
  })

  it('期限を表示し、期限切れだけを見分けられる', async () => {
    mockFetch(json(boardData))
    renderBoard()
    await screen.findByRole('region', { name: '未着手' })

    expect(screen.getByText(/（期限切れ）/)).toBeInTheDocument()
    expect(screen.getAllByText(/^期限 /)).toHaveLength(2) // 期限なしのカードには出ない
    expect(screen.getAllByText(/（期限切れ）/)).toHaveLength(1) // 今日が期限のカードは期限切れにしない
  })

  it('カードを押すと詳細画面が開き、「×」で閉じる', async () => {
    // 2つ目は、詳細画面が受け取るラベルの一覧
    mockFetch(json(boardData), json([]))
    renderBoard()

    await userEvent.click(await screen.findByRole('button', { name: '今日が期限のカード' }))
    expect(screen.getByRole('textbox', { name: 'タイトル' })).toHaveValue('今日が期限のカード')

    await userEvent.click(screen.getByRole('button', { name: '閉じる' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('HTML を含むタイトルも文字としてそのまま表示する', async () => {
    mockFetch(json(boardData))
    renderBoard()
    expect(await screen.findByText('<b>期限なし</b>のカード')).toBeInTheDocument()
  })

  it('HTTPエラーなら失敗メッセージと再読み込みを表示し、押すと再取得できる', async () => {
    const fetchMock = mockFetch(json({}, 500), json(boardData))
    renderBoard()

    expect(await screen.findByText('データを読み込めませんでした。')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: '再読み込み' }))

    expect(await screen.findByRole('region', { name: '未着手' })).toBeInTheDocument()
    expect(screen.queryByText('データを読み込めませんでした。')).not.toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('ネットワークエラーでも失敗メッセージを表示する', async () => {
    mockFetch(new TypeError('Failed to fetch'))
    renderBoard()
    expect(await screen.findByText('データを読み込めませんでした。')).toBeInTheDocument()
  })
})
