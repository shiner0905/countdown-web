import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import { AppState, Linking } from 'react-native';
import App from '../App';
import { serializeEvents, type CountdownEvent } from '../src/core';
import { DAYS_AHEAD, planNotices } from '../src/notifications/plan';
import { STORAGE_KEY } from '../src/platform/eventStorage';
import { SETTINGS_KEY } from '../src/platform/settingsStorage';

const event = (id: string, title: string, date: string, repeatsYearly = false): CountdownEvent => ({
  id,
  title,
  date,
  repeatsYearly,
});
const trip = event('trip', '泰國旅行', '2027-02-02');
const party = event('party', '跨年', '2027-01-01');
const moved = event('moved', '搬家', '2026-12-01');

const mock = (fn: unknown) => fn as jest.Mock;
const pending = async () =>
  (await Notifications.getAllScheduledNotificationsAsync()) as unknown as {
    identifier: string;
    content: { title: string; body: string };
    trigger: object;
  }[];
const settings = async () => JSON.parse((await AsyncStorage.getItem(SETTINGS_KEY)) ?? 'null');

async function open(events: CountdownEvent[], saved?: object) {
  await AsyncStorage.setItem(STORAGE_KEY, serializeEvents(events));
  if (saved) await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(saved));
  await render(<App />);
  await screen.findByText('倒數日');
}

const toggle = (label: string, value: boolean) => {
  const control = screen.getByLabelText(label);
  expect(control.props.accessibilityState.checked).toBe(!value);
  return fireEvent.press(control);
};

beforeEach(async () => {
  jest.useFakeTimers({
    now: new Date(2026, 11, 31, 9, 0),
    doNotFake: [
      'hrtime', 'nextTick', 'performance', 'queueMicrotask', 'requestAnimationFrame',
      'cancelAnimationFrame', 'requestIdleCallback', 'cancelIdleCallback', 'setImmediate',
      'clearImmediate', 'setInterval', 'clearInterval', 'setTimeout', 'clearTimeout',
    ],
  });
  await AsyncStorage.clear();
  for (const { identifier } of await pending()) {
    await Notifications.cancelScheduledNotificationAsync(identifier);
  }
  mock(Notifications.getPermissionsAsync).mockResolvedValue({ granted: true });
  mock(Notifications.requestPermissionsAsync).mockResolvedValue({ granted: true });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('通知的內容', () => {
  test('跨年：天數用發通知那天算，多筆寫在同一則，近的在前，過了的不列', () => {
    const [first, second] = planNotices([trip, party, moved], [], '2026-12-31');
    expect(first).toEqual({
      date: '2027-01-01',
      title: '2027年1月1日 星期五',
      body: '跨年：就是今天\n泰國旅行：還有 32 天',
    });
    expect(second.body).toBe('泰國旅行：還有 31 天');
  });

  test('每年重複：過了當天就改算明年，2 月 29 日在平年算 28 日', () => {
    const yearly = planNotices([event('a', '紀念日', '2020-01-01', true)], [], '2026-12-31', 2);
    expect(yearly[0].body).toBe('紀念日：就是今天');
    expect(yearly[1].body).toContain('紀念日：還有 364 天');
    const leap = planNotices([event('b', '生日', '2024-02-29', true)], [], '2027-02-26', 5);
    expect(leap.map(({ body }) => body.split('\n')[0])).toEqual([
      '生日：還有 1 天', '生日：就是今天', '生日：還有 365 天', '生日：還有 364 天', '生日：還有 363 天',
    ]);
  });

  test('不列入的不寫，那天沒有可列的就不發', () => {
    expect(planNotices([trip, party], ['trip'], '2026-12-31').map(({ date }) => date)).toEqual([
      '2027-01-01',
    ]);
    expect(planNotices([moved], [], '2026-12-31')).toEqual([]);
  });

  test('連續 60 天，每天一則不跳也不重複，最後一則提醒要打開 App', () => {
    // 三月和十一月有些地方會調夏令時間
    for (const today of ['2026-12-31', '2027-02-20', '2027-10-10']) {
      const notices = planNotices([event('a', '很久以後', '2090-01-01')], [], today);
      const days = notices.map(({ body }) => Number(/還有 (\d+) 天/.exec(body)![1]));
      expect(new Set(notices.map(({ date }) => date)).size).toBe(DAYS_AHEAD);
      expect(days).toEqual(days.map((_, i) => days[0] - i));
      expect(notices.at(-1)!.body).toContain('打開倒數日');
    }
    expect(DAYS_AHEAD).toBeLessThanOrEqual(64);
  });

  test('太多筆時寫出剩下幾筆', () => {
    const many = Array.from({ length: 13 }, (_, i) => event(`${i}`, `第${i}筆`, '2027-03-01'));
    const lines = planNotices(many, [], '2026-12-31', 5)[0].body.split('\n');
    expect(lines).toHaveLength(11);
    expect(lines[10]).toBe('另外還有 3 筆');
  });
});

describe('總開關', () => {
  test('預設關閉，不會跳出詢問，也不排通知', async () => {
    mock(Notifications.requestPermissionsAsync).mockClear();
    await open([trip]);
    expect(screen.getByLabelText('每晚 12 點通知').props.accessibilityState.checked).toBe(false);
    expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
    expect(await pending()).toEqual([]);
  });

  test('打開後排好每天當地的 00:00，關掉就全部取消', async () => {
    await open([trip]);
    await toggle('每晚 12 點通知', true);
    await waitFor(async () => expect(await pending()).toHaveLength(33));
    // 不寫時區，換時區後也是在當地的 00:00 發
    expect((await pending())[0]).toEqual({
      identifier: 'midnight-2027-01-01',
      content: { title: '2027年1月1日 星期五', body: '泰國旅行：還有 32 天', sound: false },
      trigger: {
        type: 'calendar', year: 2027, month: 1, day: 1, hour: 0, minute: 0, second: 0, repeats: false,
      },
    });
    await toggle('每晚 12 點通知', false);
    await waitFor(async () => expect(await pending()).toEqual([]));
  });

  test('改日期、取消列入、刪除都會重排', async () => {
    await open([trip, party], { midnightNotice: true });
    await waitFor(async () => expect(await pending()).toHaveLength(33));

    await fireEvent.press(screen.getByLabelText(/^泰國旅行/));
    await toggle('列入每晚通知', false);
    await fireEvent.press(screen.getByText('儲存'));
    await waitFor(async () => expect(await pending()).toHaveLength(1));
    expect((await settings()).mutedIds).toEqual(['trip']);

    await fireEvent.press(screen.getByLabelText(/^跨年/));
    await fireEvent.press(screen.getByLabelText('下個月'));
    await fireEvent.press(screen.getByLabelText('2027年2月1日 星期一'));
    await fireEvent.press(screen.getByText('儲存'));
    await waitFor(async () => expect(await pending()).toHaveLength(32));
    expect((await pending())[0].content.body).toBe('跨年：還有 31 天');
  });

  test('被拒絕時說明怎麼打開，從系統設定回來就接著完成', async () => {
    const settingsPage = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    const listen = jest.spyOn(AppState, 'addEventListener');
    listen.mockClear();
    mock(Notifications.getPermissionsAsync).mockResolvedValue({ granted: false });
    mock(Notifications.requestPermissionsAsync).mockResolvedValue({ granted: false });
    await open([trip]);
    await toggle('每晚 12 點通知', true);
    expect(await screen.findByText(/請到「設定」打開/)).toBeTruthy();
    expect(screen.getByLabelText('每晚 12 點通知').props.accessibilityState.checked).toBe(false);
    await fireEvent.press(screen.getByText('打開設定'));
    expect(settingsPage).toHaveBeenCalled();

    mock(Notifications.getPermissionsAsync).mockResolvedValue({ granted: true });
    await act(async () => {
      for (const [type, listener] of listen.mock.calls) if (type === 'change') listener('active');
    });
    await waitFor(async () => expect(await pending()).toHaveLength(33));
    expect(screen.queryByText(/請到「設定」打開/)).toBeNull();
    expect(screen.getByLabelText('每晚 12 點通知').props.accessibilityState.checked).toBe(true);
  });
});

test('詢問時 iPhone 回錯誤，也會說明怎麼打開', async () => {
  mock(Notifications.getPermissionsAsync).mockResolvedValue({ granted: false });
  mock(Notifications.requestPermissionsAsync).mockRejectedValueOnce(new Error('連不到通知服務'));
  await open([trip]);
  await toggle('每晚 12 點通知', true);
  expect(await screen.findByText(/請到「設定」打開/)).toBeTruthy();
  expect(screen.getByLabelText('每晚 12 點通知').props.accessibilityState.checked).toBe(false);
});

test('詢問視窗關掉時 App 剛好回到前景，拒絕的說明也不會被蓋掉', async () => {
  const listen = jest.spyOn(AppState, 'addEventListener');
  listen.mockClear();
  mock(Notifications.getPermissionsAsync).mockResolvedValue({ granted: false });
  mock(Notifications.requestPermissionsAsync).mockResolvedValue({ granted: false });
  await open([trip]);
  const notice = screen.getByLabelText('每晚 12 點通知');
  await act(async () => {
    notice.props.onClick({ nativeEvent: {} });
    for (let i = 0; i < 10; i += 1) await Promise.resolve(); // 已經收到拒絕，畫面還沒重畫
    for (const [type, listener] of listen.mock.calls) if (type === 'change') listener('active');
  });
  expect(screen.getByText(/請到「設定」打開/)).toBeTruthy();
});

describe('置頂', () => {
  test('置頂的放在大卡片，其他照日期排，跟通知無關', async () => {
    await open([trip, party]);
    await fireEvent.press(screen.getByLabelText(/^泰國旅行/));
    await toggle('置頂', true);
    await fireEvent.press(screen.getByText('儲存'));
    expect(screen.getByLabelText(/^置頂，泰國旅行，還有 33 天/)).toBeTruthy();
    expect(screen.getByLabelText(/^跨年，還有 1 天/)).toBeTruthy();
    await waitFor(async () => expect((await settings()).pinnedId).toBe('trip'));
    expect((await settings()).midnightNotice).toBe(false);
  });

  test('只能置頂一筆，換的時候會先說', async () => {
    await open([trip, party], { pinnedId: 'trip' });
    await fireEvent.press(screen.getByLabelText(/^跨年/));
    expect(screen.getByText('固定放在大日曆卡上，會換掉「泰國旅行」')).toBeTruthy();
    await toggle('置頂', true);
    await fireEvent.press(screen.getByText('儲存'));
    expect(screen.getByLabelText(/^置頂，跨年/)).toBeTruthy();
    expect(screen.getByLabelText(/^泰國旅行/)).toBeTruthy();
  });

  test('刪掉置頂的那筆，就換回最近的', async () => {
    const { Alert } = require('react-native');
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await open([trip, party], { pinnedId: 'trip', mutedIds: ['trip'] });
    await fireEvent.press(screen.getByLabelText(/^置頂，泰國旅行/));
    await fireEvent.press(screen.getByText('刪除'));
    const buttons = alert.mock.calls[0][2] as { style: string; onPress: () => void }[];
    await act(async () => buttons.find(({ style }) => style === 'destructive')!.onPress());
    expect(screen.getByLabelText(/^跨年/)).toBeTruthy();
    expect(screen.queryByText('置頂')).toBeNull();
    await waitFor(async () =>
      expect(await settings()).toEqual({ pinnedId: null, midnightNotice: false, mutedIds: [] }),
    );
    alert.mockRestore();
  });

  test('舊資料沒有設定、或設定壞掉，都照樣打得開', async () => {
    await AsyncStorage.setItem(SETTINGS_KEY, '{壞掉');
    await open([trip]);
    expect(screen.getByLabelText(/^泰國旅行，還有 33 天/)).toBeTruthy();
    expect(screen.queryByText('置頂')).toBeNull();
  });
});
