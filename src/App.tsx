import { useState } from 'react';
import { formatDate, groupCountdowns, type CountdownEvent } from './core';
import { CalendarPage } from './ui/CalendarPage';
import { CountdownList } from './ui/CountdownList';
import { EventDialog } from './ui/EventDialog';
import { useEvents } from './ui/useEvents';
import { useToday } from './ui/useToday';

export function App() {
  const today = useToday();
  const { events, saveFailed, add, update, remove } = useEvents();
  // null：表單沒開；'new'：新增；其他：正在修改的那一筆
  const [editing, setEditing] = useState<CountdownEvent | 'new' | null>(null);

  const { upcoming, past } = groupCountdowns(events, today);
  // 最近的一筆放大顯示；全部都過了，就放最近過去的那筆
  const [main, ...rest] = [...upcoming, ...past];
  const close = () => setEditing(null);

  return (
    <div className="app">
      <header className="wall">
        <div className="bar">
          <div>
            <h1>倒數日</h1>
            <p>今天是 {formatDate(today)}</p>
          </div>
          <button className="add" onClick={() => setEditing('new')}>
            新增
          </button>
        </div>

        {main ? (
          <CalendarPage countdown={main} onEdit={() => setEditing(main.event)} />
        ) : (
          <button className="page page-empty" onClick={() => setEditing('new')}>
            <span className="page-title">在等哪一天？</span>
            <span className="page-date">點這裡加第一個倒數日</span>
          </button>
        )}
      </header>

      <main>
        {saveFailed && (
          <p className="warning" role="alert">
            這次的改動沒有存進這台裝置，關掉網頁就會不見。請確認瀏覽器不是無痕模式，或清出一些空間。
          </p>
        )}
        <CountdownList
          heading="接下來"
          items={rest.filter((item) => item.status !== 'past')}
          onEdit={setEditing}
        />
        <CountdownList
          heading="已經過了"
          items={rest.filter((item) => item.status === 'past')}
          onEdit={setEditing}
        />
        {events.length < 2 && <p className="note">倒數日只存在這台裝置，不會上傳。</p>}
      </main>

      {editing && (
        <EventDialog
          event={editing === 'new' ? undefined : editing}
          today={today}
          onClose={close}
          onSave={(draft) => {
            if (editing === 'new') add(draft);
            else update(editing.id, draft);
            close();
          }}
          onDelete={() => {
            if (editing !== 'new') remove(editing.id);
            close();
          }}
        />
      )}
    </div>
  );
}
