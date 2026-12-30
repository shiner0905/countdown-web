import { describe, expect, it } from 'vitest';
import {
  addEvent,
  getCountdown,
  groupCountdowns,
  parseEvents,
  removeEvent,
  serializeEvents,
  updateEvent,
  validateDraft,
  type CountdownEvent,
} from '../src/core';

const today = '2026-12-30';
const make = (id: string, date: string, repeatsYearly = false): CountdownEvent => ({
  id,
  title: id,
  date,
  repeatsYearly,
});

describe('getCountdown', () => {
  it('還沒到、今天、已經過了', () => {
    expect(getCountdown(make('a', '2027-02-05'), today)).toMatchObject({ status: 'upcoming', days: 37 });
    expect(getCountdown(make('a', today), today)).toMatchObject({ status: 'today', days: 0 });
    expect(getCountdown(make('a', '2026-12-25'), today)).toMatchObject({ status: 'past', days: 5 });
  });

  it('每年重複的日子永遠不會變成已經過了', () => {
    expect(getCountdown(make('a', '2018-12-29', true), today)).toMatchObject({
      status: 'upcoming',
      days: 364,
      targetDate: '2027-12-29',
    });
  });
});

it('groupCountdowns 兩組都把離今天最近的排前面', () => {
  const events = [
    make('很久以前', '2020-01-01'),
    make('很久以後', '2030-01-01'),
    make('昨天', '2026-12-29'),
    make('今天', today),
    make('明天', '2026-12-31'),
  ];
  const { upcoming, past } = groupCountdowns(events, today);
  expect(upcoming.map((item) => item.event.id)).toEqual(['今天', '明天', '很久以後']);
  expect(past.map((item) => item.event.id)).toEqual(['昨天', '很久以前']);
});

it('validateDraft 擋下空白名稱、過長名稱和不存在的日期', () => {
  const draft = { title: '旅行', date: '2027-02-05', repeatsYearly: false };
  expect(validateDraft(draft)).toEqual({});
  expect(validateDraft({ ...draft, title: '   ' }).title).toBeDefined();
  expect(validateDraft({ ...draft, title: '長'.repeat(41) }).title).toBeDefined();
  expect(validateDraft({ ...draft, date: '' }).date).toBeDefined();
  expect(validateDraft({ ...draft, date: '2027-02-30' }).date).toBeDefined();
});

it('新增、修改、刪除都不會動到原本的陣列', () => {
  const draft = { title: ' 旅行 ', date: '2027-02-05', repeatsYearly: false };
  const empty: CountdownEvent[] = [];
  const added = addEvent(empty, 'x', draft);
  const updated = updateEvent(added, 'x', { ...draft, title: '出國' });
  expect(empty).toEqual([]);
  expect(added).toEqual([{ ...draft, id: 'x', title: '旅行' }]);
  expect(updated[0].title).toBe('出國');
  expect(removeEvent(updated, 'x')).toEqual([]);
  expect(removeEvent(updated, '別的')).toHaveLength(1);
});

describe('存檔格式', () => {
  it('存進去再讀出來一樣', () => {
    const events = [make('a', '2028-02-29', true), make('b "引號" 🎉', '2020-01-01')];
    expect(parseEvents(serializeEvents(events))).toEqual(events);
  });
  it.each(['', '不是 JSON', 'null', '[]', '{"version":2,"events":[]}', '{"version":1,"events":[{"id":"a"}]}'])(
    '讀不懂就回傳 null：%s',
    (text) => {
      expect(parseEvents(text)).toBeNull();
    },
  );
});
