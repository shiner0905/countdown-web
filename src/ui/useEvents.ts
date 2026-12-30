import { useEffect, useState } from 'react';
import { addEvent, removeEvent, updateEvent, type CountdownEvent, type EventDraft } from '../core';
import { createId, loadEvents, saveEvents, watchEvents } from '../platform/eventStorage';

/** 畫面和存檔之間的橋：每次改動都先存檔，再更新畫面。 */
export function useEvents() {
  const [events, setEvents] = useState(loadEvents);
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => watchEvents(() => setEvents(loadEvents())), []);

  const commit = (next: CountdownEvent[]) => {
    setSaveFailed(!saveEvents(next));
    setEvents(next);
  };

  return {
    events,
    saveFailed,
    add: (draft: EventDraft) => commit(addEvent(events, createId(), draft)),
    update: (id: string, draft: EventDraft) => commit(updateEvent(events, id, draft)),
    remove: (id: string) => commit(removeEvent(events, id)),
  };
}
