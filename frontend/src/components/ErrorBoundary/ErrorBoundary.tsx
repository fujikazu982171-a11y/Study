import { Component, type ReactNode } from 'react'
import styles from './ErrorBoundary.module.css'

interface Props {
  children: ReactNode
}

interface State {
  failed: boolean
}

// 描画の途中でエラーが起きても画面が真っ白にならないように、代わりの表示を出す。
// この仕組み（Error Boundary）は、今の React ではクラスで書く
export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className={styles.message} role="alert">
        <p>画面を表示できませんでした。</p>
        <button type="button" onClick={() => window.location.reload()}>
          再読み込み
        </button>
      </div>
    )
  }
}
