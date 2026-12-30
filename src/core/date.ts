/**
 * 日期計算。
 *
 * 倒數日算的是「日曆上的日子」，不是「經過幾個 24 小時」。
 * 所以日期一律存成 'YYYY-MM-DD' 字串，不存時間，也不存時區。
 * 相減時把兩個日期都當成 UTC 的零點，一天就固定是 86,400,000 毫秒，
 * 不會因為夏令時間少一小時或多一小時而算錯。
 */

/** 'YYYY-MM-DD'，例如 '2027-02-05' */
export type DateString = string;

const MS_PER_DAY = 86_400_000;
const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

interface DateParts {
  year: number;
  month: number; // 1 到 12
  day: number;
}

const pad = (value: number, length: number) => String(value).padStart(length, '0');

const toDateString = ({ year, month, day }: DateParts): DateString =>
  `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}`;

const toParts = (date: DateString): DateParts => {
  const [year, month, day] = date.split('-').map(Number);
  return { year, month, day };
};

const toUtcMs = (date: DateString): number => {
  const { year, month, day } = toParts(date);
  return Date.UTC(year, month - 1, day);
};

export const isLeapYear = (year: number): boolean =>
  (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

/** 格式對、而且日曆上真的有這一天（2027-02-29 會是 false）。 */
export function isValidDate(value: unknown): value is DateString {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const { year } = toParts(value);
  if (year < 1000) return false;
  return new Date(toUtcMs(value)).toISOString().slice(0, 10) === value;
}

/** 使用者所在時區的「今天」。不能用 toISOString()，台灣早上八點前會變成昨天。 */
export const todayOf = (now: Date): DateString =>
  toDateString({ year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() });

/** from 到 to 差幾天。to 在後面是正數，在前面是負數。 */
export const daysBetween = (from: DateString, to: DateString): number =>
  Math.round((toUtcMs(to) - toUtcMs(from)) / MS_PER_DAY);

/** 距離下一個當地午夜還有幾毫秒，讓畫面知道什麼時候該換日。 */
export function msUntilMidnight(now: Date): number {
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return midnight.getTime() - now.getTime();
}

/**
 * 每年重複的日子，下一次是哪一天（今天剛好是，就回傳今天）。
 * 2 月 29 日在平年算 2 月 28 日。
 */
export function nextYearlyDate(first: DateString, today: DateString): DateString {
  if (first >= today) return first; // 第一次都還沒到；這種格式的字串可以直接比大小
  const thisYear = toParts(today).year;
  const candidate = sameDayInYear(first, thisYear);
  return candidate >= today ? candidate : sameDayInYear(first, thisYear + 1);
}

function sameDayInYear(date: DateString, year: number): DateString {
  const { month, day } = toParts(date);
  const isMissingLeapDay = month === 2 && day === 29 && !isLeapYear(year);
  return toDateString({ year, month, day: isMissingLeapDay ? 28 : day });
}

/** '2027年2月5日 星期五' */
export function formatDate(date: DateString): string {
  const { year, month, day } = toParts(date);
  const weekday = WEEKDAYS[new Date(toUtcMs(date)).getUTCDay()];
  return `${year}年${month}月${day}日 星期${weekday}`;
}
