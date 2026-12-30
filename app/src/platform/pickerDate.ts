/**
 * iPhone 的日期選擇器用 Date（某個瞬間），core 用 'YYYY-MM-DD'（日曆上的一天）。
 * 轉換時用當地中午，前後差一小時的夏令時間也不會跳到隔壁那天。
 */
import { todayOf, type DateString } from '../core';

export function toPickerDate(date: DateString): Date {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
}

export const fromPickerDate = (date: Date): DateString => todayOf(date);
