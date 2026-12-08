import { useDeleteList } from '../../api/useDeleteList'
import { SaveError } from '../SaveError/SaveError'
import { ConfirmDelete } from './ConfirmDelete'
import { useConfirmDelete } from './useConfirmDelete'
import styles from './ListDelete.module.css'

interface Props {
  listId: number
  name: string
}

// リストの上部の「×」と、その確認画面
export function ListDelete({ listId, name }: Props) {
  const deleteList = useDeleteList(listId)
  const confirm = useConfirmDelete(deleteList)

  return (
    // data-no-drag: ここを押しても、リストの並べ替えは始めない（sensors.ts）
    <div data-no-drag>
      <button
        type="button"
        className={styles.button}
        aria-label={`リスト『${name}』を削除`}
        onClick={confirm.open}
      >
        ×
      </button>
      {deleteList.isError && <SaveError className={styles.error} />}
      {confirm.confirming && (
        <ConfirmDelete
          message={`リスト『${name}』と中のカードを削除しますか？`}
          pending={deleteList.isPending}
          onConfirm={confirm.confirm}
          onCancel={confirm.cancel}
        />
      )}
    </div>
  )
}
