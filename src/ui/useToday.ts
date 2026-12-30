import { useEffect, useState } from 'react';
import { msUntilMidnight, todayOf } from '../core';

/**
 * 今天的日期，過午夜會自己更新。
 * 手機把網頁放到背景時計時器會暫停，所以回到畫面時也要再對一次。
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
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('pageshow', refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('pageshow', refresh);
    };
  }, []);

  return today;
}
