import { useCreateList } from '../../api/useCreateList'
import { InlineAddForm } from './InlineAddForm'
import styles from './AddListForm.module.css'

export function AddListForm() {
  const createList = useCreateList()
  return (
    <InlineAddForm
      buttonText="+リスト"
      inputLabel="追加するリストの名前"
      maxLength={50}
      create={createList}
      classNames={styles}
    />
  )
}
