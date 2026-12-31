/** 把排好的通知交給 iPhone。只用手機自己的通知，不需要伺服器。 */
import * as Notifications from 'expo-notifications';
import type { MidnightNotice } from './plan';

// App 正開著的時候，半夜 12 點也照樣顯示
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

const allowed = ({ granted, ios }: Notifications.NotificationPermissionsStatus) =>
  granted || ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;

export const canNotify = async () => allowed(await Notifications.getPermissionsAsync());

/** 第一次會跳出系統的詢問視窗。拒絕過之後不會再跳，直接回傳 false。 */
export const askToNotify = async () =>
  allowed(
    await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowSound: true, allowBadge: false },
    }),
  );

const PREFIX = 'midnight-';
let queue: Promise<void> = Promise.resolve();
let latest = 0;

/**
 * 讓手機裡待發的通知跟 notices 一模一樣。
 * 同一天的代號相同，重排時會直接換掉舊的，中途被關掉也不會整批消失。
 * 連續呼叫時排隊做，已經有更新的一批在等，就跳過舊的。
 */
export function syncNotices(notices: MidnightNotice[]): Promise<void> {
  latest += 1;
  const turn = latest;
  queue = queue
    .catch(() => {})
    .then(async () => {
      if (turn !== latest) return;
      const wanted = new Set(notices.map(({ date }) => PREFIX + date));
      for (const { identifier } of await Notifications.getAllScheduledNotificationsAsync()) {
        if (identifier.startsWith(PREFIX) && !wanted.has(identifier)) {
          await Notifications.cancelScheduledNotificationAsync(identifier);
        }
      }
      for (const { date, title, body } of notices) {
        if (turn !== latest) return;
        const [year, month, day] = date.split('-').map(Number);
        await Notifications.scheduleNotificationAsync({
          identifier: PREFIX + date,
          content: { title, body, sound: false }, // 半夜不出聲
          // 不指定時區，人到了別的時區也是在當地的 00:00 發
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
            year,
            month,
            day,
            hour: 0,
            minute: 0,
            second: 0,
            repeats: false,
          },
        });
      }
    });
  return queue;
}
