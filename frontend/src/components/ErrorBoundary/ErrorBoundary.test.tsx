import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ErrorBoundary } from './ErrorBoundary'

function Broken(): never {
  throw new Error('test')
}

describe('ErrorBoundary', () => {
  it('中の部品が描画に失敗しても、メッセージと再読み込みを表示する', () => {
    // React がエラーを出力するので、テストの間は止める
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

    render(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('画面を表示できませんでした。')
    expect(screen.getByRole('button', { name: '再読み込み' })).toBeInTheDocument()
    consoleError.mockRestore()
  })
})
