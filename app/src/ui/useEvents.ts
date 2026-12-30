import { useCallback, useEffect, useRef, useState } from 'react';
import { addEvent, removeEvent, updateEvent, type CountdownEvent, type EventDraft } from '../core';
import { createId, loadEvents, saveEvents } from '../platform/eventStorage';

/**
 * 畫面和存檔之間的橋。
 * 網頁版一打開就有資料；手機要等一下，所以多了 loading（讀取中）和 failed（讀不到）。
 */
export function useEvents() {
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [events, setEvents] = useState<CountdownEvent[]>([]);
  const [saveFailed, setSaveFailed] = useState(false);
  // 存檔一次一個排隊，才不會比較早的那次最後才寫完，把新的蓋掉
  const queue = useRef<Promise<void>>(Promise.resolve());

  const load = useCallback(async () => {
    try {
      setEvents(await loadEvents());
      setStatus('ready');
    } catch {
      setStatus('failed');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const commit = (next: CountdownEvent[]) => {
    setEvents(next); // 畫面先變，不讓使用者等存檔
    queue.current = queue.current.then(async () => {
      try {
        await saveEvents(next);
        setSaveFailed(false);
      } catch {
        setSaveFailed(true);
      }
    });
  };

  return {
    status,
    events,
    saveFailed,
    retry: () => {
      setStatus('loading');
      void load();
    },
    add: (draft: EventDraft) => commit(addEvent(events, createId(), draft)),
    update: (id: string, draft: EventDraft) => commit(updateEvent(events, id, draft)),
    remove: (id: string) => commit(removeEvent(events, id)),
  };
}
