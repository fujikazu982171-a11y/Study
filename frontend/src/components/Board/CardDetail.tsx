import { useRef, useState, type KeyboardEvent, type MouseEvent } from 'react'
import type { Card } from '../../api/types'
import { useLabels } from '../../api/useLabels'
import {
  useDeleteCard,
  useUpdateCard,
  useUpdateDescription,
  useUpdateDueDate,
  useUpdateLabel,
} from '../../api/useUpdateCard'
import { ConfirmDelete } from './ConfirmDelete'
import { useFieldSave } from './useFieldSave'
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

  const labels = useLabels()
  const updateLabel = useUpdateLabel(card.id)
  const savingLabel = useRef<Promise<boolean> | null>(null)

  // ラベルは押した時点で保存する。付いているかは、ボードから受け取ったカードで判断する
  function toggleLabel(labelId: number, attach: boolean) {
    if (savingLabel.current) return
    savingLabel.current = updateLabel
      .mutateAsync({ labelId, attach })
      .then(
        () => true,
        () => false,
      )
      .finally(() => {
        savingLabel.current = null
      })
  }

  const deleteCard = useDeleteCard(card.id)
  // 削除の確認画面を出しているか
  const [confirming, setConfirming] = useState(false)
  const deleting = useRef(false)
  const deleteButton = useRef<HTMLButtonElement>(null)

  function openConfirm() {
    // 前回の失敗メッセージを消す
    deleteCard.reset()
    setConfirming(true)
  }

  function closeConfirm() {
    setConfirming(false)
    // フォーカスを戻さないと、Esc が効かなくなる
    deleteButton.current?.focus()
  }

  function cancelDelete() {
    // 削除を送った後は、取りやめられない
    if (!deleting.current) closeConfirm()
  }

  function confirmDelete() {
    if (deleting.current) return
    deleting.current = true
    // 取り直しでカードが消えると詳細画面も消えるので、mutate の onSuccess ではなく then で受ける
    // 成功した後は送り直さないので、印を戻すのは失敗したときだけ
    void deleteCard.mutateAsync().then(onClose, () => {
      deleting.current = false
      closeConfirm()
    })
  }

  async function close() {
    const results = await Promise.all([
      saveTitle(),
      saveDueDate(),
      saveDescription(),
      savingLabel.current ?? true,
    ])
    if (results.every(Boolean)) onClose()
  }

  function handleKeyDown(event: KeyboardEvent) {
    // 日本語の変換中に押したキーは、変換の操作として扱う
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    if (event.key !== 'Escape') return
    // 確認画面が出ているときは、確認画面だけを閉じる
    if (confirming) cancelDelete()
    else void close()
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
    <div className={styles.overlay} onMouseDown={handleOverlayMouseDown}>
      {/* tabIndex があると、余白を押した後でも Esc が効く */}
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-label="カード詳細"
        tabIndex={-1}
        onKeyDown={handleKeyDown}
      >
        <div className={styles.row}>
          <input
            className={styles.input}
            aria-label="タイトル"
            value={title.draft}
            onChange={(event) => title.setDraft(event.target.value)}
            onBlur={() => void saveTitle()}
            readOnly={updateCard.isPending}
            maxLength={100}
            autoFocus
          />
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
        <div className={styles.field} role="group" aria-label="優先度">
          優先度
          {labels.data?.map((label) => {
            const attached = card.labels.some((own) => own.id === label.id)
            return (
              <button
                key={label.id}
                type="button"
                className={`${styles.label} ${styles[label.color]}`}
                aria-pressed={attached}
                // disabled にするとフォーカスが外れて Esc が効かなくなるので、aria-disabled にする
                aria-disabled={updateLabel.isPending}
                onClick={() => toggleLabel(label.id, !attached)}
              >
                {attached && <span aria-hidden="true">✓ </span>}
                {label.name}
              </button>
            )
          })}
          {labels.isError && <span role="alert">データを読み込めませんでした。</span>}
        </div>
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
          updateLabel.isError ||
          deleteCard.isError) && (
          <p role="alert" className={styles.error}>
            保存できませんでした。
          </p>
        )}
        <div className={styles.actions}>
          <button ref={deleteButton} type="button" className={styles.delete} onClick={openConfirm}>
            削除
          </button>
        </div>
        {confirming && (
          <ConfirmDelete
            message={`カード『${card.title}』を削除しますか？`}
            pending={deleteCard.isPending}
            onConfirm={confirmDelete}
            onCancel={cancelDelete}
          />
        )}
      </div>
    </div>
  )
}
