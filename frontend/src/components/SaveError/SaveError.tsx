// 保存に失敗したときのメッセージ（画面要件）。置き場所ごとの見た目は className で指定する
export function SaveError({ className }: { className: string }) {
  return (
    <p role="alert" className={className}>
      保存できませんでした。
    </p>
  )
}
