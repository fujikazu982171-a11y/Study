import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { boardQueryKey } from '../../api/useBoard'
import { AddCardForm } from './AddCardForm'

function mockFetch(status = 201) {
  const fn = vi.fn().mockResolvedValue(new Response('{}', { status }))
  vi.stubGlobal('fetch', fn)
  return fn
}

async function openForm() {
  const client = new QueryClient()
  const invalidate = vi.spyOn(client, 'invalidateQueries')
  render(
    <QueryClientProvider client={client}>
      <AddCardForm listId={1} />
    </QueryClientProvider>,
  )
  await userEvent.click(screen.getByRole('button', { name: '+カード' }))
  return { input: screen.getByRole('textbox', { name: 'カードのタイトル' }), invalidate }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('AddCardForm', () => {
  it('Enter で登録し、成功したら入力欄を閉じて一覧を取り直す', async () => {
    const fetchMock = mockFetch()
    const { input, invalidate } = await openForm()

    await userEvent.type(input, '買い物{Enter}')

    expect(await screen.findByRole('button', { name: '+カード' })).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith('/api/lists/1/cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: '買い物' }),
    })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: boardQueryKey })
  })

  it('空白だけのタイトルは送信しない', async () => {
    const fetchMock = mockFetch()
    const { input } = await openForm()

    await userEvent.type(input, '　 {Enter}')

    expect(fetchMock).not.toHaveBeenCalled()
    expect(input).toBeInTheDocument()
  })

  it('Esc で取りやめ、開き直すと空になっている', async () => {
    const fetchMock = mockFetch()
    const { input } = await openForm()

    await userEvent.type(input, '書きかけ{Escape}')
    await userEvent.click(screen.getByRole('button', { name: '+カード' }))

    expect(screen.getByRole('textbox', { name: 'カードのタイトル' })).toHaveValue('')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('日本語の変換中の Enter は、送信を止める', async () => {
    mockFetch()
    const { input } = await openForm()

    // fireEvent は、preventDefault された場合に false を返す
    const notPrevented = fireEvent.keyDown(input, { key: 'Enter', isComposing: true })

    expect(notPrevented).toBe(false)
  })

  it('保存に失敗したら、メッセージを表示して入力内容を残す', async () => {
    mockFetch(500)
    const { input, invalidate } = await openForm()

    await userEvent.type(input, '買い物{Enter}')

    expect(await screen.findByRole('alert')).toHaveTextContent('保存できませんでした。')
    expect(input).toHaveValue('買い物')
    expect(invalidate).not.toHaveBeenCalled()
  })
})
