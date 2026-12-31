import { useCallback, useEffect, useRef, useState } from 'react';
import { addEvent, removeEvent, updateEvent, type CountdownEvent, type EventDraft } from '../core';
import { createId, loadEvents, saveEvents } from '../platform/eventStorage';
import {
  applyOptions,
  DEFAULT_SETTINGS,
  forgetEvent,
  loadSettings,
  saveSettings,
  type EventOptions,
  type Settings,
} from '../platform/settingsStorage';

/**
 * 畫面和存檔之間的橋。
 * 網頁版一打開就有資料；手機要等一下，所以多了 loading（讀取中）和 failed（讀不到）。
 */
export function useEvents() {
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [events, setEvents] = useState<CountdownEvent[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [saveFailed, setSaveFailed] = useState(false);
  // 存檔一次一個排隊，才不會比較早的那次最後才寫完，把新的蓋掉
  const queue = useRef<Promise<void>>(Promise.resolve());

  const load = useCallback(async () => {
    try {
      const [savedEvents, savedSettings] = await Promise.all([loadEvents(), loadSettings()]);
      setEvents(savedEvents);
      setSettings(savedSettings);
      setStatus('ready');
    } catch {
      setStatus('failed');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const save = (write: () => Promise<void>) => {
    queue.current = queue.current.then(async () => {
      try {
        await write();
        setSaveFailed(false);
      } catch {
        setSaveFailed(true);
      }
    });
  };

  // 畫面先變，不讓使用者等存檔
  const commit = (nextEvents: CountdownEvent[], nextSettings: Settings) => {
    setEvents(nextEvents);
    setSettings(nextSettings);
    save(async () => {
      await saveEvents(nextEvents);
      await saveSettings(nextSettings);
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
    settings,
    add: (draft: EventDraft, options: EventOptions) => {
      const id = createId();
      commit(addEvent(events, id, draft), applyOptions(settings, id, options));
    },
    update: (id: string, draft: EventDraft, options: EventOptions) =>
      commit(updateEvent(events, id, draft), applyOptions(settings, id, options)),
    remove: (id: string) => commit(removeEvent(events, id), forgetEvent(settings, id)),
    setMidnightNotice: (midnightNotice: boolean) => {
      const next = { ...settings, midnightNotice };
      setSettings(next);
      save(() => saveSettings(next));
    },
  };
}
