import { formatDate, groupCountdowns, todayOf, type CountdownEvent, type DateString } from '../core';

/**
 * iPhone 上每個 App 最多保留 64 則還沒發出的通知，超過的會被丟掉。
 * 每天的天數不一樣，要一天排一則，所以先排 60 天，打開 App 時再往後補。
 */
export const DAYS_AHEAD = 60;

/** 一則通知最多列幾筆，太長的話 iPhone 會直接截斷 */
const MAX_LINES = 10;

export interface MidnightNotice {
  /** 在這一天的 00:00 發 */
  date: DateString;
  title: string;
  body: string;
}

/**
 * 從明天開始，每天 00:00 一則，列出那天還沒到和就是今天的倒數日，近的在前。
 * 天數用「發通知的那一天」來算。沒有東西可列的日子就不發。
 */
export function planNotices(
  events: CountdownEvent[],
  mutedIds: string[],
  today: DateString,
  days = DAYS_AHEAD,
): MidnightNotice[] {
  const listed = events.filter((event) => !mutedIds.includes(event.id));
  const notices: MidnightNotice[] = [];
  for (let i = 1; i <= days; i += 1) {
    const date = addDays(today, i);
    const { upcoming } = groupCountdowns(listed, date);
    if (upcoming.length === 0) continue;
    const lines = upcoming.slice(0, MAX_LINES).map(({ event, status, days: left }) =>
      status === 'today' ? `${event.title}：就是今天` : `${event.title}：還有 ${left} 天`,
    );
    if (upcoming.length > MAX_LINES) lines.push(`另外還有 ${upcoming.length - MAX_LINES} 筆`);
    if (i === days) lines.push('打開倒數日，之後才會繼續通知。');
    notices.push({ date, title: formatDate(date), body: lines.join('\n') });
  }
  return notices;
}

/** 用中午來加，夏令時間差一小時也不會跳錯天 */
function addDays(date: DateString, amount: number): DateString {
  const [year, month, day] = date.split('-').map(Number);
  return todayOf(new Date(year, month - 1, day + amount, 12));
}
