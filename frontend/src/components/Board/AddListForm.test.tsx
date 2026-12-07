import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AddListForm } from './AddListForm'

function mockFetch(status = 201) {
  const fn = vi.fn().mockResolvedValue(new Response('{}', { status }))
  vi.stubGlobal('fetch', fn)
  return fn
}

async function openForm() {
  const client = new QueryClient()
  render(
    <QueryClientProvider client={client}>
      <AddListForm />
    </QueryClientProvider>,
  )
  await userEvent.click(screen.getByRole('button', { name: '+リスト' }))
  return screen.getByRole('textbox', { name: '追加するリストの名前' })
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('AddListForm', () => {
  it('Enter で名前を送り、入力欄を閉じる', async () => {
    const fetchMock = mockFetch()
    const input = await openForm()
    await userEvent.type(input, '確認待ち{Enter}')

    await waitFor(() => expect(screen.queryByRole('textbox')).not.toBeInTheDocument())
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/lists',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ name: '確認待ち' }) }),
    )
  })

  it('空白だけでは送らない', async () => {
    const fetchMock = mockFetch()
    const input = await openForm()
    await userEvent.type(input, '   {Enter}')

    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('Esc は取りやめて、送らない', async () => {
    const fetchMock = mockFetch()
    const input = await openForm()
    await userEvent.type(input, '確認待ち{Escape}')

    expect(screen.getByRole('button', { name: '+リスト' })).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('日本語の変換中の Enter では送らない', async () => {
    const fetchMock = mockFetch()
    const input = await openForm()
    fireEvent.change(input, { target: { value: 'かくにん' } })
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true })

    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('保存に失敗したら、メッセージを出して入力内容を残す', async () => {
    mockFetch(500)
    const input = await openForm()
    await userEvent.type(input, '確認待ち{Enter}')

    expect(await screen.findByRole('alert')).toHaveTextContent('保存できませんでした。')
    expect(input).toHaveValue('確認待ち')
  })
})
