import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ListName } from './ListName'

function mockFetch(status = 200) {
  const fn = vi.fn().mockResolvedValue(new Response('{}', { status }))
  vi.stubGlobal('fetch', fn)
  return fn
}

async function startEditing() {
  const client = new QueryClient()
  render(
    <QueryClientProvider client={client}>
      <ListName listId={1} name="未着手" />
    </QueryClientProvider>,
  )
  await userEvent.click(screen.getByRole('button', { name: '未着手' }))
  return screen.getByRole('textbox', { name: 'リスト名' })
}

async function expectClosed() {
  await waitFor(() => expect(screen.queryByRole('textbox')).not.toBeInTheDocument())
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('ListName', () => {
  it('Enter で、前後の空白を除いた名前を1回だけ送る', async () => {
    const fetchMock = mockFetch()
    const input = await startEditing()
    await userEvent.clear(input)
    await userEvent.type(input, ' 今週 {Enter}')

    await expectClosed()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/lists/1',
      expect.objectContaining({ method: 'PATCH', body: JSON.stringify({ name: '今週' }) }),
    )
  })

  it('欄の外を押したときも保存する', async () => {
    const fetchMock = mockFetch()
    const input = await startEditing()
    await userEvent.type(input, '今週')
    await userEvent.click(document.body)

    await expectClosed()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('Esc は取りやめて、送らない', async () => {
    const fetchMock = mockFetch()
    const input = await startEditing()
    await userEvent.type(input, '今週{Escape}')

    expect(screen.getByRole('button', { name: '未着手' })).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('空白だけなら、送らずに変更前の名前に戻す', async () => {
    const fetchMock = mockFetch()
    const input = await startEditing()
    await userEvent.clear(input)
    await userEvent.type(input, '   {Enter}')

    expect(screen.getByRole('button', { name: '未着手' })).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('日本語の変換中の Enter では保存しない', async () => {
    const fetchMock = mockFetch()
    const input = await startEditing()
    fireEvent.change(input, { target: { value: 'こんしゅう' } })
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true })

    expect(screen.getByRole('textbox', { name: 'リスト名' })).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('保存に失敗したら、メッセージを出して変更前の名前に戻す', async () => {
    mockFetch(500)
    const input = await startEditing()
    await userEvent.type(input, '今週{Enter}')

    expect(await screen.findByRole('alert')).toHaveTextContent('保存できませんでした。')
    expect(screen.getByRole('button', { name: '未着手' })).toBeInTheDocument()
  })
})
