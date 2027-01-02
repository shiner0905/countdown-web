import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { CountdownEvent, DateString } from '../core';
import type { Settings } from '../platform/settingsStorage';
import { planNotices } from './plan';
import { askToNotify, canNotify, syncNotices } from './schedule';

interface Options {
  ready: boolean;
  events: CountdownEvent[];
  settings: Settings;
  today: DateString;
  setEnabled: (enabled: boolean) => void;
}

/** 每晚 12 點的通知：資料、開關、日期一變，或回到 App 時就重排一次。 */
export function useMidnightNotice({ ready, events, settings, today, setEnabled }: Options) {
  const { midnightNotice: enabled, mutedIds } = settings;
  // 想打開，但 iPhone 的通知是關著的
  const [blocked, setBlocked] = useState(false);

  // 剛才按了打開，但還沒被允許。用 ref 記，系統詢問視窗關掉的那一刻也讀得到最新的值
  const waiting = useRef(false);

  const refresh = async () => {
    console.error('診斷：refresh', enabled, waiting.current);
    const wanted = enabled || waiting.current;
    const allowed = wanted && (await canNotify());
    if (wanted) setBlocked(!allowed);
    if (allowed && !enabled && waiting.current) {
      // 到系統設定打開通知再回來，就接著完成剛才想做的事
      waiting.current = false;
      setEnabled(true);
    }
    await syncNotices(allowed ? planNotices(events, mutedIds, today) : []);
  };
  const latest = useRef(refresh);
  useEffect(() => {
    latest.current = refresh;
  });

  useEffect(() => {
    if (ready) void latest.current().catch(() => {});
  }, [ready, enabled, events, mutedIds, today]);

  useEffect(() => {
    if (!ready) return;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void latest.current().catch(() => {});
    });
    return () => subscription.remove();
  }, [ready]);

  return {
    on: enabled && !blocked,
    blocked,
    toggle: async (next: boolean) => {
      console.error('診斷：toggle', next);
      waiting.current = next;
      // iPhone 偶爾會回錯誤而不是「不允許」。當成還沒允許，開關彈回去時才有說明
      const allowed = next && (await askToNotify().catch((e) => {
        console.error('診斷：詢問出錯', String(e));
        return false;
      }));
      console.error('診斷：詢問結果', allowed);
      waiting.current = next && !allowed;
      setBlocked(waiting.current);
      setEnabled(allowed);
    },
  };
}
