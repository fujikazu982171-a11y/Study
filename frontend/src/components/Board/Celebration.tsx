import type { CSSProperties } from 'react'
import styles from './Celebration.module.css'

// 飾りの位置と時間は、番号から計算する。描き直しても同じ場所になる
const stars = Array.from({ length: 7 }, (_, i) => ({
  top: `${(i * 23) % 55}%`,
  left: `${35 + ((i * 37) % 70)}%`,
  animationDelay: `${i * 0.45}s`,
}))

const colors = ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#c77dff', '#ff9f45']

const confetti = Array.from({ length: 60 }, (_, i) => ({
  left: `${(i * 17) % 100}%`,
  background: colors[i % colors.length],
  animationDelay: `${((i * 7) % 20) / 10}s`,
  animationDuration: `${2.4 + (i % 5) * 0.3}s`,
}))

// クラッカーは左下と右下。紙の粒が、画面の中ほどへ向かって飛び出す
const bursts = Array.from({ length: 14 }, (_, i) => ({
  '--x': `${6 + ((i * 11) % 34)}vw`,
  '--y': `${-(18 + ((i * 13) % 45))}vh`,
  background: colors[i % colors.length],
}))

// 10個ごとの豪華な飾り。見た目だけなので、読み上げの対象にしない
export function Celebration() {
  return (
    <div className={styles.layer} aria-hidden="true" data-testid="celebration">
      {stars.map((style, i) => (
        <span key={i} className={styles.star} style={style} />
      ))}
      {confetti.map((style, i) => (
        <span key={i} className={styles.confetti} style={style} />
      ))}
      {[styles.left, styles.right].map((side) => (
        <div key={side} className={`${styles.cracker} ${side}`}>
          {bursts.map((style, i) => (
            <span key={i} className={styles.burst} style={style as CSSProperties} />
          ))}
          <span className={styles.popper}>🎉</span>
        </div>
      ))}
    </div>
  )
}
