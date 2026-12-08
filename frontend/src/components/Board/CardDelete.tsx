import type { Card } from '../../api/types'
import { useDeleteCard } from '../../api/useUpdateCard'
import { SaveError } from '../SaveError/SaveError'
import { ConfirmDelete } from './ConfirmDelete'
import { useConfirmDelete } from './useConfirmDelete'
import styles from './CardDetail.module.css'

interface Props {
  card: Card
  onDeleted: () => void
}

// 詳細画面の下にある「削除」ボタンと、その確認画面
export function CardDelete({ card, onDeleted }: Props) {
  const deleteCard = useDeleteCard(card.id)
  const confirm = useConfirmDelete(deleteCard, onDeleted)

  return (
    <>
      {deleteCard.isError && <SaveError className={styles.error} />}
      <div className={styles.actions}>
        <button type="button" className={styles.delete} onClick={confirm.open}>
          削除
        </button>
      </div>
      {confirm.confirming && (
        <ConfirmDelete
          message={`カード『${card.title}』を削除しますか？`}
          pending={deleteCard.isPending}
          onConfirm={confirm.confirm}
          onCancel={confirm.cancel}
        />
      )}
    </>
  )
}
