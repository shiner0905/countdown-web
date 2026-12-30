import { afterEach, describe, expect, it } from 'vitest';
import {
  daysBetween,
  formatDate,
  isLeapYear,
  isValidDate,
  msUntilMidnight,
  nextYearlyDate,
  todayOf,
} from '../src/core';

const originalTimeZone = process.env.TZ;
const useTimeZone = (name: string) => {
  process.env.TZ = name;
};
afterEach(() => {
  process.env.TZ = originalTimeZone;
});

describe('daysBetween', () => {
  it.each([
    ['同一天', '2026-12-30', '2026-12-30', 0],
    ['明天', '2026-12-30', '2026-12-31', 1],
    ['昨天', '2026-12-30', '2026-12-29', -1],
    ['跨年', '2026-12-30', '2027-02-05', 37],
    ['大月月底', '2027-01-31', '2027-02-01', 1],
    ['小月月底', '2027-04-30', '2027-05-01', 1],
    ['平年二月底', '2027-02-28', '2027-03-01', 1],
    ['閏年二月底', '2028-02-28', '2028-03-01', 2],
    ['整個閏年', '2028-01-01', '2029-01-01', 366],
    ['整百年不是閏年', '2100-02-28', '2100-03-01', 1],
  ])('%s', (_name, from, to, days) => {
    expect(daysBetween(from, to)).toBe(days);
  });

  it('跟一天一天往後數的結果一樣（1999 到 2033 年）', () => {
    const monthDays = (y: number) => [31, isLeapYear(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    let count = 0;
    for (let y = 1999; y <= 2033; y++) {
      monthDays(y).forEach((length, m) => {
        for (let d = 1; d <= length; d++) {
          const date = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
          expect(daysBetween('1999-01-01', date)).toBe(count++);
        }
      });
    }
  });

  it('遇到夏令時間那天也不會少算（紐約 2027-03-14 只有 23 小時）', () => {
    useTimeZone('America/New_York');
    expect(new Date(2027, 2, 15).getTime() - new Date(2027, 2, 14).getTime()).toBe(23 * 3_600_000);
    expect(daysBetween('2027-03-13', '2027-03-15')).toBe(2);
  });
});

describe('todayOf', () => {
  it('同一個瞬間，台北和紐約的今天不一樣', () => {
    const now = new Date('2026-12-30T17:00:00Z'); // 台北 12/31 凌晨一點
    useTimeZone('Asia/Taipei');
    expect(todayOf(now)).toBe('2026-12-31');
    useTimeZone('America/New_York');
    expect(todayOf(now)).toBe('2026-12-30');
  });

  it('台北午夜前後一秒會換日', () => {
    useTimeZone('Asia/Taipei');
    expect(todayOf(new Date('2026-12-31T15:59:59Z'))).toBe('2026-12-31');
    expect(todayOf(new Date('2026-12-31T16:00:00Z'))).toBe('2027-01-01');
  });

  it('台北早上八點前不會變成昨天', () => {
    useTimeZone('Asia/Taipei');
    expect(todayOf(new Date('2026-12-29T23:30:00Z'))).toBe('2026-12-30'); // 早上 7:30
  });
});

describe('msUntilMidnight', () => {
  it('算到當地的午夜', () => {
    useTimeZone('Asia/Taipei');
    expect(msUntilMidnight(new Date('2026-12-31T15:59:59Z'))).toBe(1000);
    expect(msUntilMidnight(new Date('2026-12-31T16:00:00Z'))).toBe(86_400_000);
  });

  it('夏令時間那天只有 23 小時', () => {
    useTimeZone('America/New_York');
    expect(msUntilMidnight(new Date(2027, 2, 14))).toBe(23 * 3_600_000);
  });
});

describe('isValidDate', () => {
  it.each(['2027-02-28', '2028-02-29', '2000-02-29', '1949-12-31'])('%s 有這一天', (value) => {
    expect(isValidDate(value)).toBe(true);
  });
  it.each(['2027-02-29', '2100-02-29', '2027-04-31', '2027-13-01', '2027-00-10', '0026-01-01', '2027-2-5', '', null, 20270205])(
    '%s 不算日期',
    (value) => {
      expect(isValidDate(value)).toBe(false);
    },
  );
});

describe('nextYearlyDate', () => {
  it.each([
    ['今年還沒到', '2018-12-31', '2026-12-30', '2026-12-31'],
    ['今天剛好是', '2018-12-30', '2026-12-30', '2026-12-30'],
    ['今年已經過了', '2018-12-29', '2026-12-30', '2027-12-29'],
    ['第一次在好幾年後', '2030-05-01', '2026-12-30', '2030-05-01'],
    ['閏日，平年算 2/28', '2024-02-29', '2027-01-01', '2027-02-28'],
    ['閏日，閏年就是 2/29', '2024-02-29', '2028-01-01', '2028-02-29'],
    ['閏日，平年 2/28 過後跳到閏年', '2024-02-29', '2027-03-01', '2028-02-29'],
    ['閏日，閏年 2/28 當天還沒到', '2024-02-29', '2028-02-28', '2028-02-29'],
  ])('%s', (_name, first, today, expected) => {
    expect(nextYearlyDate(first, today)).toBe(expected);
  });
});

describe('formatDate', () => {
  it('包含正確的星期，不受時區影響', () => {
    for (const zone of ['Asia/Taipei', 'America/Los_Angeles', 'Pacific/Kiritimati']) {
      useTimeZone(zone);
      expect(formatDate('2026-12-30')).toBe('2026年12月30日 星期三');
      expect(formatDate('2027-02-05')).toBe('2027年2月5日 星期五');
    }
  });
});
