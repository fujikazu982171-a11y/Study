import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Board as BoardData } from '../../api/types'
import { boardQueryKey } from '../../api/useBoard'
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
          label: { id: 1, name: '高', color: 'red' },
        },
        {
          id: 2,
          listId: 1,
          title: '今日が期限のカード',
          description: null,
          dueDate: daysFromToday(0),
          position: 2,
          label: null,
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
          label: null,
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

  it('優先度の色を名前つきで表示する', async () => {
    mockFetch(json(boardData))
    renderBoard()
    await screen.findByRole('region', { name: '未着手' })
    expect(screen.getByLabelText('優先度: 高')).toBeInTheDocument()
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

  it('「✓ 完了」→ 確認で「完了」を選ぶと、動物とほめる言葉を表示する', async () => {
    const fetchMock = mockFetch(json(boardData), json({ totalCompleted: 2 }), json(boardData))
    renderBoard()

    await userEvent.click(
      await screen.findByRole('button', { name: '「今日が期限のカード」を完了' }),
    )
    // 詳細画面は開かず、確認画面だけが出る
    expect(screen.queryByRole('textbox', { name: 'タイトル' })).not.toBeInTheDocument()
    await userEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: '完了' }),
    )

    expect(await screen.findByText('よく頑張ってるね！')).toBeInTheDocument()
    expect(screen.getByText('これまでに2個完了')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'ねこ' })).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith('/api/cards/2/complete', { method: 'POST' })

    await userEvent.click(screen.getByRole('button', { name: '閉じる' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it.each([
    [9, false],
    [10, true],
    [20, true],
    [21, false],
  ])('%i個目の完了で、豪華な飾りを出すかどうか', async (total, gorgeous) => {
    mockFetch(json(boardData), json({ totalCompleted: total }), json(boardData))
    renderBoard()

    await userEvent.click(
      await screen.findByRole('button', { name: '「今日が期限のカード」を完了' }),
    )
    await userEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: '完了' }),
    )
    await screen.findByText(`これまでに${total}個完了`)

    expect(screen.queryByTestId('celebration') !== null).toBe(gorgeous)
  })

  it('完了の確認画面で Enter を押すと、完了する', async () => {
    const fetchMock = mockFetch(json(boardData), json({ totalCompleted: 2 }), json(boardData))
    renderBoard()

    await userEvent.click(
      await screen.findByRole('button', { name: '「今日が期限のカード」を完了' }),
    )
    const confirm = within(screen.getByRole('alertdialog'))
    expect(confirm.getByRole('button', { name: '完了' })).toHaveFocus()
    await userEvent.keyboard('{Enter}')

    expect(await screen.findByText('これまでに2個完了')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith('/api/cards/2/complete', { method: 'POST' })
  })

  it('Enter の押しっぱなしでは、完了の確認画面のボタンは押されない', async () => {
    mockFetch(json(boardData))
    renderBoard()

    await userEvent.click(
      await screen.findByRole('button', { name: '「今日が期限のカード」を完了' }),
    )
    const button = within(screen.getByRole('alertdialog')).getByRole('button', { name: '完了' })

    // false は、ブラウザ標準の動き（ボタンを押す）を止めたことを表す
    expect(fireEvent.keyDown(button, { key: 'Enter', repeat: true })).toBe(false)
  })

  it('完了の確認で「キャンセル」を選ぶと、何も送らない', async () => {
    const fetchMock = mockFetch(json(boardData))
    renderBoard()

    await userEvent.click(
      await screen.findByRole('button', { name: '「今日が期限のカード」を完了' }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'キャンセル' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('完了の保存に失敗したら、メッセージを表示し、お祝いはしない', async () => {
    mockFetch(json(boardData), json({}, 500), json(boardData))
    renderBoard()

    await userEvent.click(
      await screen.findByRole('button', { name: '「今日が期限のカード」を完了' }),
    )
    await userEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: '完了' }),
    )

    expect(await screen.findByText('保存できませんでした。')).toBeInTheDocument()
    expect(screen.queryByText(/これまでに/)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '今日が期限のカード' })).toBeInTheDocument()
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

  it('表示した後の取り直しに失敗しても、ボードは表示したままにする', async () => {
    mockFetch(json(boardData), json({}, 500))
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <Board />
      </QueryClientProvider>,
    )
    await screen.findByRole('region', { name: '未着手' })

    await act(() => client.refetchQueries({ queryKey: boardQueryKey }))
    await waitFor(() => expect(client.getQueryState(boardQueryKey)?.status).toBe('error'))

    expect(screen.getByRole('region', { name: '未着手' })).toBeInTheDocument()
    expect(screen.queryByText('データを読み込めませんでした。')).not.toBeInTheDocument()
  })

  it('リストが0件でも、リストを追加できる', async () => {
    mockFetch(json({ lists: [] }))
    renderBoard()

    expect(await screen.findByRole('button', { name: '+リスト' })).toBeInTheDocument()
    expect(screen.queryByRole('region')).not.toBeInTheDocument()
  })

  it('ネットワークエラーでも失敗メッセージを表示する', async () => {
    mockFetch(new TypeError('Failed to fetch'))
    renderBoard()
    expect(await screen.findByText('データを読み込めませんでした。')).toBeInTheDocument()
  })
})
