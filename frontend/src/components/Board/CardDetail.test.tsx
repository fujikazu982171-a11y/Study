import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Card } from '../../api/types'
import { boardQueryKey } from '../../api/useBoard'
import { labelsQueryKey } from '../../api/useLabels'
import { CardDetail } from './CardDetail'

const card: Card = {
  id: 5,
  listId: 1,
  title: '買い物',
  description: null,
  dueDate: null,
  position: 1,
  label: null,
}

function mockFetch(status = 200) {
  const fn = vi.fn().mockResolvedValue(new Response('{}', { status }))
  vi.stubGlobal('fetch', fn)
  return fn
}

function renderDetail(shown: Card = card) {
  const client = new QueryClient()
  // ラベルの一覧は受け取り済みにしておく
  client.setQueryData(labelsQueryKey, [
    { id: 1, name: '赤', color: 'red' },
    { id: 4, name: '青', color: 'blue' },
  ])
  const invalidate = vi.spyOn(client, 'invalidateQueries')
  const onClose = vi.fn()
  render(
    <QueryClientProvider client={client}>
      <CardDetail card={shown} onClose={onClose} />
    </QueryClientProvider>,
  )
  return { input: screen.getByRole('textbox', { name: 'タイトル' }), invalidate, onClose }
}

async function retype(input: HTMLElement, text: string) {
  await userEvent.clear(input)
  await userEvent.type(input, text)
}

const request = {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ title: '掃除' }),
}

// 閉じる操作の3通り
const closeActions = {
  '「×」': () => userEvent.click(screen.getByRole('button', { name: '閉じる' })),
  // 画面の外側（背景）を押すと、dialog の要素そのものが受け取る
  画面の外側: () => userEvent.click(screen.getByRole('dialog', { name: 'カード詳細' })),
  Esc: () => userEvent.keyboard('{Escape}'),
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('CardDetail', () => {
  it('後ろの画面を操作できない形（モーダル）で開き、タイトル欄を選んだ状態にする', () => {
    const showModal = vi.spyOn(HTMLDialogElement.prototype, 'showModal')
    const { input } = renderDetail()

    expect(showModal).toHaveBeenCalled()
    expect(screen.getByRole('dialog', { name: 'カード詳細' })).toBeInstanceOf(HTMLDialogElement)
    expect(input).toHaveFocus()
    showModal.mockRestore()
  })

  it('タイトル欄に、見出しの「タイトル」を表示する', () => {
    renderDetail()

    expect(screen.getByText('タイトル')).toBeVisible()
  })

  it('欄の外を押すと保存して一覧を取り直し、画面は開いたままにする', async () => {
    const fetchMock = mockFetch()
    const { input, invalidate, onClose } = renderDetail()

    await retype(input, '　掃除 ')
    await userEvent.click(screen.getByText('優先度'))

    await waitFor(() => expect(input).toHaveValue('掃除'))
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith('/api/cards/5', request)
    expect(invalidate).toHaveBeenCalledWith({ queryKey: boardQueryKey })
    expect(onClose).not.toHaveBeenCalled()
  })

  it.each(Object.entries(closeActions))('%s で、保存を1回だけ行って閉じる', async (_, action) => {
    const fetchMock = mockFetch()
    const { input, onClose } = renderDetail()

    await retype(input, '掃除')
    await action()

    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith('/api/cards/5', request)
  })

  it.each([
    ['変更なし', '買い物'],
    ['空白だけ', '　 '],
  ])('%s のときは送信せずに閉じる', async (_, text) => {
    const fetchMock = mockFetch()
    const { input, onClose } = renderDetail()

    await retype(input, text)
    await closeActions.Esc()

    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('空欄にして欄の外を押すと、変更前の内容に戻す', async () => {
    mockFetch()
    const { input } = renderDetail()

    await userEvent.clear(input)
    await userEvent.click(screen.getByText('優先度'))

    expect(input).toHaveValue('買い物')
  })

  it.each(Object.entries(closeActions))(
    '%s で閉じるときに保存に失敗したら、開いたまま変更前に戻す',
    async (_, action) => {
      mockFetch(500)
      const { input, onClose } = renderDetail()

      await retype(input, '掃除')
      await action()

      expect(await screen.findByRole('alert')).toHaveTextContent('保存できませんでした。')
      expect(input).toHaveValue('買い物')
      expect(onClose).not.toHaveBeenCalled()
    },
  )

  it('期限を選んで欄を離れると保存し、一覧を取り直す', async () => {
    const fetchMock = mockFetch()
    const { invalidate } = renderDetail()
    const date = screen.getByLabelText('期限')

    fireEvent.change(date, { target: { value: '2026-12-24' } })
    fireEvent.blur(date)

    await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: boardQueryKey }))
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith('/api/cards/5/due-date', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dueDate: '2026-12-24' }),
    })
    expect(date).toHaveValue('2026-12-24')
  })

  it('日付を消して閉じると、null を送って解除する', async () => {
    const fetchMock = mockFetch()
    const { onClose } = renderDetail({ ...card, dueDate: '2026-12-24' })

    fireEvent.change(screen.getByLabelText('期限'), { target: { value: '' } })
    await closeActions['「×」']()

    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
      '/api/cards/5/due-date',
      expect.objectContaining({ body: JSON.stringify({ dueDate: null }) }),
    )
  })

  it('年月日の一部だけを消した状態は、解除せずに変更前に戻す', () => {
    const fetchMock = mockFetch()
    renderDetail({ ...card, dueDate: '2026-12-24' })
    const date = screen.getByLabelText('期限')

    fireEvent.change(date, { target: { value: '' } })
    // テスト用の画面は入力の途中を再現できないので、ブラウザの判定を差し替える
    Object.defineProperty(date, 'validity', { value: { badInput: true } })
    fireEvent.blur(date)

    expect(date).toHaveValue('2026-12-24')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('期限の保存に失敗したら、開いたまま変更前に戻す', async () => {
    mockFetch(500)
    const { onClose } = renderDetail({ ...card, dueDate: '2026-12-24' })
    const date = screen.getByLabelText('期限')

    fireEvent.change(date, { target: { value: '2026-12-31' } })
    await closeActions.Esc()

    expect(await screen.findByRole('alert')).toHaveTextContent('保存できませんでした。')
    expect(date).toHaveValue('2026-12-24')
    expect(onClose).not.toHaveBeenCalled()
  })

  it('複数行の説明を入力して閉じると、改行を含めて保存する', async () => {
    const fetchMock = mockFetch()
    const { onClose } = renderDetail()

    await userEvent.type(screen.getByRole('textbox', { name: '説明' }), '1行目{Enter}2行目')
    await closeActions['「×」']()

    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith('/api/cards/5/description', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ description: '1行目\n2行目' }),
    })
  })

  it('説明を空欄にすると、null を送る', async () => {
    const fetchMock = mockFetch()
    renderDetail({ ...card, description: 'メモ' })

    await userEvent.clear(screen.getByRole('textbox', { name: '説明' }))
    await userEvent.click(screen.getByText('優先度'))

    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
      '/api/cards/5/description',
      expect.objectContaining({ body: JSON.stringify({ description: null }) }),
    )
  })

  it('説明の保存に失敗したら、開いたまま変更前に戻す', async () => {
    mockFetch(500)
    const { onClose } = renderDetail({ ...card, description: 'メモ' })
    const description = screen.getByRole('textbox', { name: '説明' })

    await userEvent.type(description, '追記')
    await closeActions.Esc()

    expect(await screen.findByRole('alert')).toHaveTextContent('保存できませんでした。')
    expect(description).toHaveValue('メモ')
    expect(onClose).not.toHaveBeenCalled()
  })

  it.each([
    ['付いていない色を押すと、付ける', null, 'false', 'PUT'],
    ['付いている色を押すと、外す', { id: 1, name: '赤', color: 'red' as const }, 'true', 'DELETE'],
  ])('%s', async (_, label, pressed, method) => {
    const fetchMock = mockFetch()
    const { invalidate } = renderDetail({ ...card, label })
    const red = screen.getByRole('button', { name: '赤' })
    expect(red).toHaveAttribute('aria-pressed', pressed)

    await userEvent.click(red)

    expect(fetchMock).toHaveBeenCalledExactlyOnceWith('/api/cards/5/labels/1', { method })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: boardQueryKey })
  })

  it('ラベルの保存に失敗したら、メッセージを表示して操作前のままにする', async () => {
    mockFetch(500)
    renderDetail()
    const red = screen.getByRole('button', { name: '赤' })

    await userEvent.click(red)

    expect(await screen.findByRole('alert')).toHaveTextContent('保存できませんでした。')
    expect(red).toHaveAttribute('aria-pressed', 'false')
  })

  async function openConfirm() {
    await userEvent.click(screen.getByRole('button', { name: '削除' }))
    return screen.getByRole('alertdialog', { name: 'カード『買い物』を削除しますか？' })
  }

  it('削除を押すと確認画面を出し、まだ送信しない', async () => {
    const fetchMock = mockFetch()
    renderDetail()

    const confirm = await openConfirm()

    expect(within(confirm).getByRole('button', { name: 'キャンセル' })).toHaveFocus()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('確認で削除を選ぶと、削除して一覧を取り直し、閉じる', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetchMock)
    const { invalidate, onClose } = renderDetail()

    const confirm = await openConfirm()
    await userEvent.dblClick(within(confirm).getByRole('button', { name: '削除' }))

    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith('/api/cards/5', { method: 'DELETE' })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: boardQueryKey })
  })

  it.each([
    [
      'キャンセル',
      async () => await userEvent.click(screen.getByRole('button', { name: 'キャンセル' })),
    ],
    ['Esc', async () => await userEvent.keyboard('{Escape}')],
  ])('確認で %s を選ぶと、何も送らず詳細画面は開いたままにする', async (_, action) => {
    const fetchMock = mockFetch()
    const { onClose } = renderDetail()

    await openConfirm()
    await action()

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '削除' })).toHaveFocus()
    expect(fetchMock).not.toHaveBeenCalled()
    expect(onClose).not.toHaveBeenCalled()
  })

  it('削除に失敗したら、メッセージを表示して開いたままにする', async () => {
    mockFetch(500)
    const { onClose } = renderDetail()

    const confirm = await openConfirm()
    await userEvent.click(within(confirm).getByRole('button', { name: '削除' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('保存できませんでした。')
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()
  })

  it('日本語の変換中の Esc では閉じない', () => {
    const fetchMock = mockFetch()
    const { input, onClose } = renderDetail()

    fireEvent.keyDown(input, { key: 'Escape', isComposing: true })

    expect(onClose).not.toHaveBeenCalled()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
