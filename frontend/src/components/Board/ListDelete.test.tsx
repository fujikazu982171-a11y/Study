import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { boardQueryKey } from '../../api/useBoard'
import { ListDelete } from './ListDelete'

function mockFetch(status = 204) {
  const fn = vi.fn().mockResolvedValue(new Response(null, { status }))
  vi.stubGlobal('fetch', fn)
  return fn
}

async function openConfirm() {
  const client = new QueryClient()
  const invalidate = vi.spyOn(client, 'invalidateQueries')
  render(
    <QueryClientProvider client={client}>
      <ListDelete listId={1} name="未着手" />
    </QueryClientProvider>,
  )
  await userEvent.click(screen.getByRole('button', { name: 'リスト『未着手』を削除' }))
  const dialog = screen.getByRole('alertdialog', {
    name: 'リスト『未着手』と中のカードを削除しますか？',
  })
  return { dialog, invalidate }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('ListDelete', () => {
  it('「×」で確認画面を出し、まだ送信しない', async () => {
    const fetchMock = mockFetch()
    const { dialog } = await openConfirm()

    expect(within(dialog).getByRole('button', { name: 'キャンセル' })).toHaveFocus()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('確認で削除を選ぶと、1回だけ削除してボードを取り直す', async () => {
    const fetchMock = mockFetch()
    const { dialog, invalidate } = await openConfirm()

    await userEvent.dblClick(within(dialog).getByRole('button', { name: '削除' }))

    await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: boardQueryKey }))
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith('/api/lists/1', { method: 'DELETE' })
  })

  it.each([
    [
      'キャンセル',
      async () => await userEvent.click(screen.getByRole('button', { name: 'キャンセル' })),
    ],
    ['Esc', async () => await userEvent.keyboard('{Escape}')],
  ])('確認で %s を選ぶと、何も送らない', async (_, action) => {
    const fetchMock = mockFetch()
    await openConfirm()

    await action()

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'リスト『未着手』を削除' })).toHaveFocus()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('削除に失敗したら、メッセージを表示する', async () => {
    mockFetch(500)
    const { dialog, invalidate } = await openConfirm()

    await userEvent.click(within(dialog).getByRole('button', { name: '削除' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('保存できませんでした。')
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(invalidate).not.toHaveBeenCalled()
  })
})
