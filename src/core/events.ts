/** 倒數日的資料長什麼樣子，以及新增、修改、刪除、排序、存取格式。 */
import { daysBetween, isValidDate, nextYearlyDate, type DateString } from './date';

/** 使用者填的內容 */
export interface EventDraft {
  title: string;
  date: DateString;
  repeatsYearly: boolean;
}

/** 存起來的一筆倒數日 */
export interface CountdownEvent extends EventDraft {
  id: string;
}

export interface Countdown {
  event: CountdownEvent;
  /** 實際倒數的那一天。每年重複時，是下一次的日期。 */
  targetDate: DateString;
  status: 'upcoming' | 'today' | 'past';
  /** 還有幾天，或已經過了幾天。永遠不是負數。 */
  days: number;
}

export const MAX_TITLE_LENGTH = 40;

export function getCountdown(event: CountdownEvent, today: DateString): Countdown {
  const targetDate = event.repeatsYearly ? nextYearlyDate(event.date, today) : event.date;
  const diff = daysBetween(today, targetDate);
  const status = diff === 0 ? 'today' : diff > 0 ? 'upcoming' : 'past';
  return { event, targetDate, status, days: Math.abs(diff) };
}

/** 分成「還沒到」和「已經過了」兩組，各自把離今天最近的排前面。 */
export function groupCountdowns(events: CountdownEvent[], today: DateString) {
  const all = events.map((event) => getCountdown(event, today)).sort((a, b) => a.days - b.days);
  return {
    upcoming: all.filter((item) => item.status !== 'past'),
    past: all.filter((item) => item.status === 'past'),
  };
}

/** 檢查使用者填的內容。沒問題就回傳空物件。 */
export function validateDraft(draft: EventDraft): { title?: string; date?: string } {
  const errors: { title?: string; date?: string } = {};
  const title = draft.title.trim();
  if (!title) errors.title = '請輸入名稱';
  else if (title.length > MAX_TITLE_LENGTH) errors.title = `名稱最多 ${MAX_TITLE_LENGTH} 個字`;
  if (!isValidDate(draft.date)) errors.date = '請選一個日期';
  return errors;
}

// 以下都回傳新陣列，不改原本的，React 才看得出資料變了。

export const addEvent = (events: CountdownEvent[], id: string, draft: EventDraft) => [
  ...events,
  { ...draft, id, title: draft.title.trim() },
];

export const updateEvent = (events: CountdownEvent[], id: string, draft: EventDraft) =>
  events.map((event) => (event.id === id ? { ...draft, id, title: draft.title.trim() } : event));

export const removeEvent = (events: CountdownEvent[], id: string) =>
  events.filter((event) => event.id !== id);

// 存檔格式。version 是留給以後改格式時，用來認出舊資料。

export const serializeEvents = (events: CountdownEvent[]): string =>
  JSON.stringify({ version: 1, events });

/** 讀不懂就回傳 null，讓呼叫的人決定怎麼辦，不要默默當成沒有資料。 */
export function parseEvents(text: string): CountdownEvent[] | null {
  try {
    const data = JSON.parse(text);
    if (data?.version !== 1 || !Array.isArray(data.events)) return null;
    return data.events.every(isCountdownEvent) ? data.events : null;
  } catch {
    return null;
  }
}

function isCountdownEvent(value: unknown): value is CountdownEvent {
  if (typeof value !== 'object' || value === null) return false;
  const event = value as Record<string, unknown>;
  return (
    typeof event.id === 'string' &&
    typeof event.title === 'string' &&
    typeof event.repeatsYearly === 'boolean' &&
    isValidDate(event.date)
  );
}
