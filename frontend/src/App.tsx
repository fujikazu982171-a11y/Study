import { Board } from './components/Board/Board'
import styles from './App.module.css'

export default function App() {
  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <h1 className={styles.title}>タスク管理</h1>
      </header>
      <main className={styles.main}>
        <Board />
      </main>
    </div>
  )
}
