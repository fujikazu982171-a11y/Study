import { useLayoutEffect, useRef, type ComponentPropsWithoutRef, type RefObject } from 'react'
import styles from './Modal.module.css'

interface Props extends ComponentPropsWithoutRef<'dialog'> {
  /** 開いたときに選んでおく要素 */
  initialFocus: RefObject<HTMLElement | null>
}

// ボード画面の上に重ねて表示する画面。ブラウザ標準の <dialog> を showModal() で開くので、
// 後ろの画面は操作できず、Tab キーでも後ろへ移らない。
// 要素そのものが背景全体を覆う。中身は子の要素に置く
export function Modal({ initialFocus, className, children, ...rest }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useLayoutEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    const previous = document.activeElement
    dialog.showModal()
    initialFocus.current?.focus()
    return () => {
      dialog.close()
      // 閉じたら、開く前に選んでいた要素へ戻す
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus()
    }
  }, [initialFocus])

  return (
    <dialog
      ref={ref}
      className={`${styles.modal} ${className ?? ''}`}
      // Esc はキーの操作として呼び出し側で扱うので、ブラウザが自分で閉じないようにする
      onCancel={(event) => event.preventDefault()}
      {...rest}
    >
      {children}
    </dialog>
  )
}
