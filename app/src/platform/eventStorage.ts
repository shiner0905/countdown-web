/**
 * 把倒數日存在這支手機裡（AsyncStorage）。
 * 跟網頁版的 localStorage 做同樣的事，差別是這裡每次讀寫都要等一下，所以都是 async。
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { parseEvents, serializeEvents, type CountdownEvent } from '../core';

export const STORAGE_KEY = 'countdown-app/events';
export const BACKUP_KEY = 'countdown-app/events-unreadable';

/** 手機讀不到存檔時會丟出錯誤，不能當成「沒有資料」，否則下一次存檔會把舊的蓋掉。 */
export async function loadEvents(): Promise<CountdownEvent[]> {
  const text = await AsyncStorage.getItem(STORAGE_KEY);
  if (text === null) return [];
  const events = parseEvents(text);
  if (events) return events;
  // 讀到了但內容壞掉：先留一份原文，才不會被下一次存檔蓋掉。
  await AsyncStorage.setItem(BACKUP_KEY, text);
  return [];
}

export const saveEvents = (events: CountdownEvent[]): Promise<void> =>
  AsyncStorage.setItem(STORAGE_KEY, serializeEvents(events));

export const createId = (): string =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
