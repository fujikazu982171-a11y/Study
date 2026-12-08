import { useRef, type KeyboardEvent, type MouseEvent } from 'react'
import type { Card } from '../../api/types'
import { useUpdateCard, useUpdateDescription, useUpdateDueDate } from '../../api/useUpdateCard'
import { isComposing } from '../../utils/keyboard'
import { Modal } from '../Modal/Modal'
import { SaveError } from '../SaveError/SaveError'
import { CardDelete } from './CardDelete'
import { LabelPicker } from './LabelPicker'
import { useFieldSave } from './useFieldSave'
import { useLabelSave } from './useLabelSave'
import styles from './CardDetail.module.css'

interface Props {
  card: Card
  onClose: () => void
}

export function CardDetail({ card, onClose }: Props) {
  const updateCard = useUpdateCard(card.id)
  const updateDueDate = useUpdateDueDate(card.id)
  const title = useFieldSave(card.title, (value) => updateCard.mutateAsync(value))
  // 日付欄の「なし」は空文字。送るときに null にする
  const dueDate = useFieldSave(card.dueDate ?? '', (value) =>
    updateDueDate.mutateAsync(value || null),
  )
  const dueDateInput = useRef<HTMLInputElement>(null)
  const updateDescription = useUpdateDescription(card.id)
  const description = useFieldSave(card.description ?? '', (value) =>
    updateDescription.mutateAsync(value || null),
  )

  function saveDescription() {
    // 空白や改行だけなら、説明なしにする
    return description.save(description.draft.trim() === '' ? '' : description.draft)
  }

  function saveTitle() {
    const next = title.draft.trim()
    return title.save(next === '' ? null : next)
  }

  function saveDueDate() {
    // 年月日の一部だけを消した状態は、値が空になる。解除と区別して、変更前に戻す
    const incomplete = dueDateInput.current?.validity.badInput
    return dueDate.save(incomplete ? null : dueDate.draft)
  }

  const labelSave = useLabelSave(card.id)
  const titleInput = useRef<HTMLInputElement>(null)

  async function close() {
    const results = await Promise.all([
      saveTitle(),
      saveDueDate(),
      saveDescription(),
      labelSave.waitForSave(),
    ])
    if (results.every(Boolean)) onClose()
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (isComposing(event) || event.key !== 'Escape') return
    event.preventDefault()
    void close()
  }

  // 「×」や画面の外側を押したときは、先に「欄から外れる」が起きないようにして、
  // 保存と閉じる処理を close の1か所で行う
  function handleCloseMouseDown(event: MouseEvent) {
    event.preventDefault()
  }

  function handleOverlayMouseDown(event: MouseEvent) {
    if (event.target !== event.currentTarget) return
    event.preventDefault()
    void close()
  }

  return (
    <Modal
      className={styles.overlay}
      initialFocus={titleInput}
      aria-label="カード詳細"
      onMouseDown={handleOverlayMouseDown}
      onKeyDown={handleKeyDown}
    >
      {/* tabIndex があると、余白を押した後でも Esc が効く */}
      <div className={styles.dialog} tabIndex={-1}>
        <div className={styles.row}>
          <label className={styles.titleField}>
            タイトル
            <input
              ref={titleInput}
              className={styles.input}
              value={title.draft}
              onChange={(event) => title.setDraft(event.target.value)}
              onBlur={() => void saveTitle()}
              readOnly={updateCard.isPending}
              maxLength={100}
            />
          </label>
          <button
            type="button"
            className={styles.close}
            aria-label="閉じる"
            onMouseDown={handleCloseMouseDown}
            onClick={() => void close()}
          >
            ×
          </button>
        </div>
        <LabelPicker card={card} pending={labelSave.isPending} onToggle={labelSave.toggle} />
        <label className={styles.field}>
          期限
          {/* 入力の途中の値を送らないように、欄を離れたときと閉じるときに保存する */}
          <input
            ref={dueDateInput}
            type="date"
            className={styles.date}
            value={dueDate.draft}
            onChange={(event) => dueDate.setDraft(event.target.value)}
            onBlur={() => void saveDueDate()}
            readOnly={updateDueDate.isPending}
            max="9999-12-31"
          />
        </label>
        <label className={styles.descriptionField}>
          説明
          <textarea
            className={styles.description}
            value={description.draft}
            onChange={(event) => description.setDraft(event.target.value)}
            onBlur={() => void saveDescription()}
            readOnly={updateDescription.isPending}
            maxLength={1000}
            rows={6}
          />
        </label>
        {(updateCard.isError ||
          updateDueDate.isError ||
          updateDescription.isError ||
          labelSave.isError) && <SaveError className={styles.error} />}
        <CardDelete card={card} onDeleted={onClose} />
      </div>
    </Modal>
  )
}
