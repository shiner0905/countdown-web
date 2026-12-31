/** 月曆要用的月份計算。月份存成 'YYYY-MM'，跟日期一樣不碰時區。 */
import { todayOf, type DateString } from '../core';

export type MonthString = string;

const FIRST: MonthString = '1000-01';
const LAST: MonthString = '9999-12';

export const monthOf = (date: DateString): MonthString => date.slice(0, 7);

const parts = (month: MonthString) => month.split('-').map(Number) as [number, number];

export const formatMonth = (month: MonthString): string => {
  const [year, number] = parts(month);
  return `${year}年${number}月`;
};

/** 往前或往後幾個月。超出範圍就停在邊界。 */
export function addMonths(month: MonthString, amount: number): MonthString {
  const [year, number] = parts(month);
  const result = monthOf(todayOf(new Date(year, number - 1 + amount, 1, 12)));
  if (amount < 0 && (result < FIRST || result > month)) return FIRST;
  if (amount > 0 && (result > LAST || result < month)) return LAST;
  return result;
}

/** 這個月排成一週一列，從週日開始。前後不屬於這個月的格子是 null。 */
export function weeksOf(month: MonthString): (DateString | null)[][] {
  const [year, number] = parts(month);
  const blanks = new Date(year, number - 1, 1, 12).getDay();
  const count = new Date(year, number, 0, 12).getDate();
  const cells: (DateString | null)[] = [
    ...Array<null>(blanks).fill(null),
    ...Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
}
