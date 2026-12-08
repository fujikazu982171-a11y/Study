import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// テスト用の画面（jsdom）には showModal と close がないので、開閉の状態だけを補う。
// 後ろの画面を操作できなくする動きは、ブラウザで確認する
/* eslint-disable @typescript-eslint/unbound-method -- 定義の有無を見るだけで、呼び出しはしない */
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.open = true
}
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  this.open = false
}
/* eslint-enable @typescript-eslint/unbound-method */

afterEach(() => {
  cleanup()
})
