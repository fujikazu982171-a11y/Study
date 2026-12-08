import { useRef } from 'react'
import { isMilestone, pickAnimal, praise } from '../../utils/reward'
import { Modal } from '../Modal/Modal'
import { Celebration } from './Celebration'
import styles from './Reward.module.css'

interface Props {
  /** 今回を含む、これまでに完了した個数 */
  total: number
  onClose: () => void
}

// 完了のお祝い。「閉じる」か Esc で閉じる
export function Reward({ total, onClose }: Props) {
  const closeButton = useRef<HTMLButtonElement>(null)
  const animal = pickAnimal(total)
  const message = praise(total)
  const milestone = isMilestone(total)

  return (
    <Modal
      className={styles.overlay}
      initialFocus={closeButton}
      aria-label={message}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return
        event.preventDefault()
        onClose()
      }}
    >
      {milestone && <Celebration />}
      <div className={milestone ? `${styles.dialog} ${styles.gorgeous}` : styles.dialog}>
        <p className={styles.animal} role="img" aria-label={animal.name}>
          {animal.emoji}
        </p>
        <p className={styles.message}>{message}</p>
        <p className={styles.total}>これまでに{total}個完了</p>
        <button ref={closeButton} type="button" className={styles.close} onClick={onClose}>
          閉じる
        </button>
      </div>
    </Modal>
  )
}
