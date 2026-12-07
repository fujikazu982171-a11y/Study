/** Date を、ローカル時間の yyyy-MM-dd にする */
export function toDateString(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * 期限の表示。「期限 12/10」。今年でなければ年を付けて「期限 2025/12/10」。
 * dueDate は yyyy-MM-dd。today は今日の日付（テストで差し替えられるよう引数にする）。
 */
export function formatDue(dueDate: string, today: Date = new Date()): string {
  const [year, month, day] = dueDate.split('-').map(Number)
  const text = `${month}/${day}`
  return year === today.getFullYear() ? `期限 ${text}` : `期限 ${year}/${text}`
}

/** 期限が今日より前なら期限切れ（今日が期限のカードは期限切れではない） */
export function isOverdue(dueDate: string, today: Date = new Date()): boolean {
  // yyyy-MM-dd は文字列のまま比較すると日付順になる
  return dueDate < toDateString(today)
}
