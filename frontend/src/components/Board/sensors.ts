import { KeyboardSensor, PointerActivationConstraints, PointerSensor } from '@dnd-kit/dom'

export const sensors = [
  PointerSensor.configure({
    // 少し動かすまではドラッグにしない。動かさずに離せば、今までどおり詳細画面が開く。
    // 指で触る場合は、画面のスクロールと区別するために長押しにする
    activationConstraints: (event) =>
      event.pointerType === 'touch'
        ? [new PointerActivationConstraints.Delay({ value: 250, tolerance: 5 })]
        : [new PointerActivationConstraints.Distance({ value: 5 })],
    // タイトルやリスト名（ボタン）の上からでもドラッグできるようにする。
    // 入力欄の上（文字を選ぶ操作）と、data-no-drag を付けた部分（リストの削除）は、ドラッグにしない
    preventActivation: (event) =>
      event.target instanceof HTMLInputElement ||
      (event.target instanceof Element && event.target.closest('[data-no-drag]') !== null),
  }),
  KeyboardSensor,
]
