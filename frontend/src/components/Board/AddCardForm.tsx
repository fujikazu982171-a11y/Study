import { useCreateCard } from '../../api/useCreateCard'
import { InlineAddForm } from './InlineAddForm'
import styles from './AddCardForm.module.css'

export function AddCardForm({ listId }: { listId: number }) {
  const createCard = useCreateCard(listId)
  return (
    <InlineAddForm
      buttonText="+カード"
      inputLabel="カードのタイトル"
      maxLength={100}
      create={createCard}
      classNames={styles}
    />
  )
}
