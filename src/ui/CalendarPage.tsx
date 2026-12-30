import type { CSSProperties } from 'react';
import { formatDate, type Countdown } from '../core';

/** 最上面那張大日曆紙：離今天最近的倒數日。 */
export function CalendarPage({ countdown, onEdit }: { countdown: Countdown; onEdit: () => void }) {
  const { event, status, days, targetDate } = countdown;
  // 數字越多位就縮越小，CSS 用 --digits 算字級
  const style = { '--digits': String(days).length } as CSSProperties;

  return (
    <button className="page" style={style} onClick={onEdit}>
      <span className="page-title">{event.title}</span>
      {status === 'today' ? (
        <span className="page-today">就是今天</span>
      ) : (
        <span className="page-count">
          <small>{status === 'past' ? '已經過了' : '還有'}</small>
          <strong>{days}</strong>
          <small>天</small>
        </span>
      )}
      <span className="page-date">
        {formatDate(targetDate)}
        {event.repeatsYearly && '，每年'}
      </span>
    </button>
  );
}
