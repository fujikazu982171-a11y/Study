import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { boardQueryKey } from '../../api/useBoard'
import { ListSort } from './ListSort'

function mockFetch(status = 204) {
  const fn = vi.fn().mockResolvedValue(new Response(null, { status }))
  vi.stubGlobal('fetch', fn)
  return fn
}

function renderSort(disabled = false) {
  const client = new QueryClient()
  const invalidate = vi.spyOn(client, 'invalidateQueries')
  render(
    <QueryClientProvider client={client}>
      <ListSort listId={1} name="未着手" disabled={disabled} />
    </QueryClientProvider>,
  )
  return { invalidate }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('ListSort', () => {
  it.each([
    ['期限順', 'dueDate'],
    ['優先度順', 'priority'],
  ])('「%s」を押すと、並べ替えを送ってボードを取り直す', async (text, by) => {
    const fetchMock = mockFetch()
    const { invalidate } = renderSort()

    await userEvent.click(
      screen.getByRole('button', { name: `リスト『未着手』を${text}に並べ替え` }),
    )

    await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: boardQueryKey }))
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith('/api/lists/1/card-order', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ by }),
    })
  })

  it('disabled のときは、押せない', () => {
    renderSort(true)

    for (const button of screen.getAllByRole('button')) expect(button).toBeDisabled()
  })

  it('保存に失敗したら、メッセージを表示する', async () => {
    mockFetch(500)
    renderSort()

    await userEvent.click(
      screen.getByRole('button', { name: 'リスト『未着手』を期限順に並べ替え' }),
    )

    expect(await screen.findByRole('alert')).toHaveTextContent('保存できませんでした。')
  })
})
