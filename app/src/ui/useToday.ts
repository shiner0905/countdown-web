import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { msUntilMidnight, todayOf } from '../core';

/**
 * 今天的日期，過午夜會自己更新。
 * App 在背景時計時器會暫停，所以回到畫面時也要再對一次。
 * 網頁版聽的是 visibilitychange，這裡換成 AppState。
 */
export function useToday(): string {
  const [today, setToday] = useState(() => todayOf(new Date()));

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const refresh = () => {
      const now = new Date();
      setToday(todayOf(now));
      clearTimeout(timer);
      timer = setTimeout(refresh, msUntilMidnight(now) + 100);
    };
    refresh();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, []);

  return today;
}
