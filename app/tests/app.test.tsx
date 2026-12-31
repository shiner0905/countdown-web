import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Alert, AppState } from 'react-native';
import App from '../App';
import { serializeEvents, type CountdownEvent } from '../src/core';
import { BACKUP_KEY, STORAGE_KEY } from '../src/platform/eventStorage';
import { fromPickerDate, toPickerDate } from '../src/platform/pickerDate';
import { addMonths, weeksOf } from '../src/ui/calendar';

const event = (id: string, title: string, date: string, repeatsYearly = false): CountdownEvent => ({
  id,
  title,
  date,
  repeatsYearly,
});

const saved = async () => JSON.parse((await AsyncStorage.getItem(STORAGE_KEY)) ?? 'null')?.events;

async function open(events?: CountdownEvent[]) {
  if (events) await AsyncStorage.setItem(STORAGE_KEY, serializeEvents(events));
  await render(<App />);
  await screen.findByText('倒數日');
}

const NOW = new Date(2026, 11, 31, 9, 0);

beforeEach(async () => {
  // 只假造「現在幾點」，其他計時器照常走
  jest.useFakeTimers({
    now: NOW,
    doNotFake: [
      'hrtime', 'nextTick', 'performance', 'queueMicrotask', 'requestAnimationFrame',
      'cancelAnimationFrame', 'requestIdleCallback', 'cancelIdleCallback', 'setImmediate',
      'clearImmediate', 'setInterval', 'clearInterval', 'setTimeout', 'clearTimeout',
    ],
  });
  await AsyncStorage.clear();
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('第一次打開是空的，會請人新增', async () => {
  await open();
  expect(screen.getByText('今天是 2026年12月31日 星期四')).toBeTruthy();
  expect(screen.getByText('在等哪一天？')).toBeTruthy();
});

test('新增一筆，畫面馬上出現，也存進手機', async () => {
  await open();
  await fireEvent.press(screen.getByText('新增'));
  await fireEvent.changeText(screen.getByLabelText('名稱'), '  泰國旅行 ');
  await fireEvent.press(screen.getByLabelText('下個月'));
  await fireEvent.press(screen.getByLabelText('下個月'));
  await fireEvent.press(screen.getByLabelText('2027年2月5日 星期五'));
  expect(screen.getByText('還有 36 天')).toBeTruthy();
  await fireEvent(screen.getByLabelText('每年重複'), 'valueChange', true);
  await fireEvent.press(screen.getByText('儲存'));

  expect(screen.getByLabelText('泰國旅行，還有 36 天，2027年2月5日 星期五，每年')).toBeTruthy();
  await waitFor(async () =>
    expect(await saved()).toEqual([
      expect.objectContaining({ title: '泰國旅行', date: '2027-02-05', repeatsYearly: true }),
    ]),
  );
});

test('月曆標出選到的日子和今天，翻月份不會改到日期', async () => {
  await open([event('a', '開學', '2027-01-04')]);
  await fireEvent.press(screen.getByLabelText(/^開學/));
  expect(screen.getByLabelText('2027年1月4日 星期一').props.accessibilityState.selected).toBe(true);
  await fireEvent.press(screen.getByLabelText('上個月'));
  expect(screen.getByLabelText('2026年12月31日 星期四，今天')).toBeTruthy();
  await fireEvent.press(screen.getByText('儲存'));
  await waitFor(async () => expect((await saved())[0].date).toBe('2027-01-04'));
});

test('按年月可以改用滾輪，選完月曆會跳到那個月', async () => {
  await open([event('a', '開學', '2027-02-15')]);
  await fireEvent.press(screen.getByLabelText(/^開學/));
  await fireEvent.press(screen.getByLabelText('2027年2月，選年份和月份'));
  expect(screen.queryByLabelText('下個月')).toBeNull();
  await fireEvent(screen.getByTestId('date-wheel'), 'valueChange', {}, new Date(2030, 6, 1, 12));
  await fireEvent.press(screen.getByLabelText('2030年7月，回到月曆'));
  expect(screen.getByLabelText('2030年7月1日 星期一').props.accessibilityState.selected).toBe(true);
});

test('月曆的格子排得對，閏年和年份邊界也對', () => {
  expect(weeksOf('2027-02')[0]).toEqual([
    null, '2027-02-01', '2027-02-02', '2027-02-03', '2027-02-04', '2027-02-05', '2027-02-06',
  ]);
  expect(weeksOf('2028-02').flat().filter(Boolean)).toHaveLength(29);
  expect(weeksOf('2027-05')).toHaveLength(6);
  expect(addMonths('2026-12', 1)).toBe('2027-01');
  expect(addMonths('2027-01', -1)).toBe('2026-12');
  expect(addMonths('9999-12', 1)).toBe('9999-12');
  expect(addMonths('1000-01', -1)).toBe('1000-01');
});

test('名稱空白時不能按儲存，清除名稱後也一樣', async () => {
  await open();
  await fireEvent.press(screen.getByText('新增'));
  await fireEvent.press(screen.getByText('儲存'));
  expect(screen.getByText('新增倒數日')).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('名稱'), '開學');
  await fireEvent.press(screen.getByLabelText('清除名稱'));
  expect(screen.getByLabelText('名稱').props.value).toBe('');
  expect(screen.queryByLabelText('清除名稱')).toBeNull();
  await fireEvent.press(screen.getByText('儲存'));
  expect(screen.getByText('新增倒數日')).toBeTruthy();
  expect(await saved()).toBeUndefined();
});

test('最近的放大顯示，其他分成接下來和已經過了', async () => {
  await open([
    event('a', '開學', '2027-02-15'),
    event('b', '跨年', '2026-12-31'),
    event('c', '搬家', '2026-12-01'),
  ]);
  expect(screen.getByText('就是今天')).toBeTruthy();
  expect(screen.getByText('接下來')).toBeTruthy();
  expect(screen.getByText('已經過了')).toBeTruthy();
  expect(screen.getByLabelText('開學，還有 46 天，2027年2月15日 星期一')).toBeTruthy();
  expect(screen.getByLabelText('搬家，已過 30 天，2026年12月1日 星期二')).toBeTruthy();
});

test('修改一筆，其他欄位不變', async () => {
  await open([event('a', '開學', '2027-02-15')]);
  await fireEvent.press(screen.getByLabelText(/^開學/));
  await fireEvent.changeText(screen.getByLabelText('名稱'), '小學開學');
  await fireEvent.press(screen.getByText('儲存'));
  await waitFor(async () => expect(await saved()).toEqual([event('a', '小學開學', '2027-02-15')]));
});

test('刪除要先確認，確認後才真的刪', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await open([event('a', '開學', '2027-02-15')]);
  await fireEvent.press(screen.getByLabelText(/^開學/));
  await fireEvent.press(screen.getByText('刪除'));
  expect(await saved()).toHaveLength(1);

  const confirm = alert.mock.calls[0][2]!.find((button) => button.style === 'destructive')!;
  await act(async () => confirm.onPress!());
  await waitFor(async () => expect(await saved()).toEqual([]));
  expect(screen.getByText('在等哪一天？')).toBeTruthy();
});

test('關掉再打開，資料還在', async () => {
  await open([event('a', '開學', '2027-02-15')]);
  await screen.unmount();
  await render(<App />);
  expect(await screen.findByLabelText(/^開學/)).toBeTruthy();
});

test('手機讀不到存檔時不當成空的，可以再試一次', async () => {
  await AsyncStorage.setItem(STORAGE_KEY, serializeEvents([event('a', '開學', '2027-02-15')]));
  jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('讀取失敗'));
  await render(<App />);
  expect(await screen.findByText(/讀不到這支手機裡的倒數日/)).toBeTruthy();
  expect(screen.queryByText('新增')).toBeNull();
  await fireEvent.press(screen.getByText('再試一次'));
  expect(await screen.findByLabelText(/^開學/)).toBeTruthy();
});

test('存檔內容壞掉時先留一份原文', async () => {
  await AsyncStorage.setItem(STORAGE_KEY, '{壞掉');
  await open();
  expect(await AsyncStorage.getItem(BACKUP_KEY)).toBe('{壞掉');
});

test('存檔失敗會告訴使用者', async () => {
  await open();
  jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('空間滿了'));
  await fireEvent.press(screen.getByText('新增'));
  await fireEvent.changeText(screen.getByLabelText('名稱'), '開學');
  await fireEvent.press(screen.getByText('儲存'));
  expect(await screen.findByText(/沒有存進手機/)).toBeTruthy();
});

test('開著過午夜，天數會自己少一天', async () => {
  jest.setSystemTime(new Date(2026, 11, 31, 23, 59, 59, 500));
  await open([event('a', '開學', '2027-02-15')]);
  expect(screen.getByLabelText(/^開學，還有 46 天/)).toBeTruthy();
  jest.setSystemTime(new Date(2027, 0, 1, 0, 0, 0, 100)); // 半秒後計時器會響，那時已經是隔天
  expect(await screen.findByLabelText(/^開學，還有 45 天/, {}, { timeout: 3000 })).toBeTruthy();
});

test('從背景回來會重新對日期', async () => {
  const listen = jest.spyOn(AppState, 'addEventListener');
  listen.mockClear(); // 只留這個測試登記的，不要叫醒前面測試已經關掉的畫面
  await open([event('a', '開學', '2027-02-15')]);
  jest.setSystemTime(new Date(2027, 0, 3, 8, 0));
  await act(async () => {
    for (const [type, listener] of listen.mock.calls) if (type === 'change') listener('active');
  });
  expect(screen.getByLabelText(/^開學，還有 43 天/)).toBeTruthy();
});

test('日期選擇器來回轉換不會差一天', () => {
  for (const date of ['1000-01-01', '2024-02-29', '2026-12-31', '2027-01-01', '9999-12-31']) {
    expect(fromPickerDate(toPickerDate(date))).toBe(date);
  }
  expect(fromPickerDate(new Date(2027, 1, 5, 0, 0))).toBe('2027-02-05');
  expect(fromPickerDate(new Date(2027, 1, 5, 23, 59))).toBe('2027-02-05');
});
