/**
 * 把倒數日存在這台裝置的瀏覽器裡（localStorage）。
 * 做 React Native 版時只要換掉這個檔案，src/core 不用動。
 */
import { parseEvents, serializeEvents, type CountdownEvent } from '../core';

export const STORAGE_KEY = 'countdown-web/events';
export const BACKUP_KEY = 'countdown-web/events-unreadable';

export function loadEvents(): CountdownEvent[] {
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    if (text === null) return [];
    const events = parseEvents(text);
    if (events) return events;
    // 資料壞了：先留一份原文，才不會被下一次存檔蓋掉。
    localStorage.setItem(BACKUP_KEY, text);
    return [];
  } catch {
    return []; // 有些瀏覽器設定會完全擋掉 localStorage
  }
}

/** 存成功回傳 true。空間滿了或被瀏覽器擋住會是 false。 */
export function saveEvents(events: CountdownEvent[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, serializeEvents(events));
    return true;
  } catch {
    return false;
  }
}

/** 另一個分頁改了資料時通知這一頁。回傳取消監聽的函式。 */
export function watchEvents(onChange: () => void): () => void {
  const listener = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) onChange();
  };
  window.addEventListener('storage', listener);
  return () => window.removeEventListener('storage', listener);
}

/** 不用 crypto.randomUUID()：手機用區網 http 網址測試時，瀏覽器不提供它。 */
export const createId = (): string =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
