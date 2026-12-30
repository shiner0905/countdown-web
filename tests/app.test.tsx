// @vitest-environment jsdom
/** 用模擬的瀏覽器操作整個畫面：新增、修改、刪除、重新整理、過午夜。 */
import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { BACKUP_KEY, STORAGE_KEY } from '../src/platform/eventStorage';

beforeEach(() => {
  process.env.TZ = 'Asia/Taipei';
  localStorage.clear();
  vi.useFakeTimers({ shouldAdvanceTime: true, now: new Date('2026-12-30T04:00:00Z') });
  // jsdom 還沒有做 <dialog> 的開關，補上最簡單的版本
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.open = false;
  };
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const setup = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

async function addCountdown(user: ReturnType<typeof setup>, title: string, date: string, yearly = false) {
  await user.click(screen.getByRole('button', { name: '新增' }));
  const dialog = within(screen.getByRole('dialog'));
  await user.type(dialog.getByLabelText('名稱'), title);
  await user.clear(dialog.getByLabelText('日期'));
  await user.type(dialog.getByLabelText('日期'), date);
  if (yearly) await user.click(dialog.getByRole('checkbox'));
  await user.click(dialog.getByRole('button', { name: '儲存' }));
}

it('新增後看得到天數，重新整理還在', async () => {
  const user = setup();
  render(<App />);
  expect(screen.getByText('在等哪一天？')).toBeDefined();

  await addCountdown(user, '全家旅行', '2027-02-05');
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByRole('button', { name: /全家旅行.*還有.*37.*天/ })).toBeDefined();

  cleanup(); // 關掉整個畫面再重開，等於重新整理
  render(<App />);
  expect(screen.getByRole('button', { name: /全家旅行.*還有.*37.*天/ })).toBeDefined();
});

it('最近的排最上面，過去的另外一區', async () => {
  const user = setup();
  render(<App />);
  await addCountdown(user, '明年的事', '2027-12-01');
  await addCountdown(user, '上週的事', '2026-12-23');
  await addCountdown(user, '生日', '2018-01-02', true);

  const names = screen.getAllByRole('button').map((button) => button.textContent);
  expect(names[1]).toContain('生日');
  expect(names[1]).toContain('3');
  expect(names[2]).toContain('明年的事');
  expect(names[3]).toContain('上週的事');
  expect(names[3]).toContain('已過7天');
});

it('修改和刪除會存起來，刪除要按兩次', async () => {
  const user = setup();
  render(<App />);
  await addCountdown(user, '旅行', '2027-02-05');

  await user.click(screen.getByRole('button', { name: /旅行/ }));
  await user.clear(screen.getByLabelText('名稱'));
  await user.type(screen.getByLabelText('名稱'), '出國');
  await user.click(screen.getByRole('button', { name: '儲存' }));
  expect(localStorage.getItem(STORAGE_KEY)).toContain('出國');

  await user.click(screen.getByRole('button', { name: /出國/ }));
  await user.click(screen.getByRole('button', { name: '刪除' }));
  expect(localStorage.getItem(STORAGE_KEY)).toContain('出國');
  await user.click(screen.getByRole('button', { name: '再按一次就刪除' }));
  expect(localStorage.getItem(STORAGE_KEY)).not.toContain('出國');
  expect(screen.getByText('在等哪一天？')).toBeDefined();
});

it('沒填名稱不能儲存，取消不會留下資料', async () => {
  const user = setup();
  render(<App />);
  await user.click(screen.getByRole('button', { name: '新增' }));
  await user.click(screen.getByRole('button', { name: '儲存' }));
  expect(screen.getByText('請輸入名稱')).toBeDefined();
  await user.click(screen.getByRole('button', { name: '取消' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
});

it('開著過午夜，天數自己少一天', async () => {
  const user = setup();
  render(<App />);
  await addCountdown(user, '旅行', '2027-01-01');
  expect(screen.getByRole('button', { name: /旅行.*還有.*2/ })).toBeDefined();
  act(() => vi.advanceTimersByTime(12 * 3_600_000 + 1000)); // 中午 → 隔天零點過後
  expect(screen.getByRole('button', { name: /旅行.*還有.*1/ })).toBeDefined();
  act(() => vi.advanceTimersByTime(24 * 3_600_000));
  expect(screen.getByRole('button', { name: /旅行.*就是今天/ })).toBeDefined();
});

it('計時器停住時，回到畫面會重新對日期', () => {
  render(<App />);
  expect(screen.getByText(/12月30日/)).toBeDefined();
  vi.setSystemTime(new Date('2027-01-03T04:00:00Z'));
  act(() => void document.dispatchEvent(new Event('visibilitychange')));
  expect(screen.getByText(/2027年1月3日/)).toBeDefined();
});

it('存檔壞掉時留一份原文，不會直接蓋掉', () => {
  localStorage.setItem(STORAGE_KEY, '{壞掉了');
  render(<App />);
  expect(screen.getByText('在等哪一天？')).toBeDefined();
  expect(localStorage.getItem(BACKUP_KEY)).toBe('{壞掉了');
});

it('存不進去時會告訴使用者', async () => {
  const user = setup();
  render(<App />);
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('QuotaExceededError');
  });
  await addCountdown(user, '旅行', '2027-02-05');
  expect(screen.getByText(/沒有存進這台裝置/)).toBeDefined();
});
