import type { KeyboardEvent } from 'react'

// 日本語の変換中に押したキーは、変換の操作として扱う（Enter で登録しない、Esc で閉じない）
export function isComposing(event: KeyboardEvent): boolean {
  // keyCode は非推奨だが、変換を確定する Enter で isComposing が false になるブラウザのために残す
  return event.nativeEvent.isComposing || event.keyCode === 229
}
