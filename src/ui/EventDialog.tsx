import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  getCountdown,
  isValidDate,
  MAX_TITLE_LENGTH,
  validateDraft,
  type CountdownEvent,
  type EventDraft,
} from '../core';

interface Props {
  /** 有給就是修改，沒給就是新增 */
  event?: CountdownEvent;
  today: string;
  onSave: (draft: EventDraft) => void;
  onDelete: () => void;
  onClose: () => void;
}

export function EventDialog({ event, today, onSave, onDelete, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const isNew = !event;
  const [draft, setDraft] = useState<EventDraft>(
    event ?? { title: '', date: today, repeatsYearly: false },
  );
  const [errors, setErrors] = useState<ReturnType<typeof validateDraft>>({});
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  // showModal() 會自動鎖住後面的畫面，按 Esc 也能關。
  // 新增時直接讓使用者打名稱；修改時不搶焦點，免得手機鍵盤跳出來擋住畫面。
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    if (isNew) titleRef.current?.focus();
    return () => dialog?.close();
  }, [isNew]);

  const change = (part: Partial<EventDraft>) => setDraft({ ...draft, ...part });

  const submit = (submitEvent: FormEvent) => {
    submitEvent.preventDefault();
    const found = validateDraft(draft);
    setErrors(found);
    if (Object.keys(found).length === 0) onSave(draft);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="dialog-heading"
      onCancel={(cancelEvent) => {
        cancelEvent.preventDefault(); // 由 React 決定何時移除，不讓瀏覽器自己關
        onClose();
      }}
    >
      <form onSubmit={submit} noValidate>
        <h2 id="dialog-heading" tabIndex={-1}>
          {isNew ? '新增倒數日' : '修改倒數日'}
        </h2>

        <label htmlFor="event-title">名稱</label>
        <input
          id="event-title"
          ref={titleRef}
          value={draft.title}
          maxLength={MAX_TITLE_LENGTH}
          placeholder="例如：全家旅行"
          autoComplete="off"
          aria-invalid={Boolean(errors.title)}
          aria-describedby="event-title-error"
          onChange={(e) => change({ title: e.target.value })}
        />
        <p className="error" id="event-title-error" role="alert">
          {errors.title}
        </p>

        <label htmlFor="event-date">日期</label>
        <input
          id="event-date"
          type="date"
          value={draft.date}
          min="1000-01-01"
          max="9999-12-31"
          aria-invalid={Boolean(errors.date)}
          aria-describedby="event-date-hint"
          onChange={(e) => change({ date: e.target.value })}
        />
        <p className={errors.date ? 'error' : 'hint'} id="event-date-hint" aria-live="polite">
          {errors.date ?? describe(draft, today)}
        </p>

        <label className="check">
          <input
            type="checkbox"
            checked={draft.repeatsYearly}
            onChange={(e) => change({ repeatsYearly: e.target.checked })}
          />
          每年重複，例如生日和紀念日
        </label>

        <div className="actions">
          <button type="button" className="button" onClick={onClose}>
            取消
          </button>
          <button type="submit" className="button button-main">
            儲存
          </button>
        </div>

        {!isNew && (
          <button
            type="button"
            className="button button-delete"
            onClick={() => (confirmingDelete ? onDelete() : setConfirmingDelete(true))}
          >
            {confirmingDelete ? '再按一次就刪除' : '刪除'}
          </button>
        )}
      </form>
    </dialog>
  );
}

/** 選日期時馬上告訴使用者算出來是幾天 */
function describe(draft: EventDraft, today: string): string {
  if (!isValidDate(draft.date)) return '';
  const { status, days } = getCountdown({ ...draft, id: '' }, today);
  if (status === 'today') return '就是今天';
  return status === 'past' ? `已經過了 ${days} 天` : `還有 ${days} 天`;
}
