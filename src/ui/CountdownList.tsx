import { formatDate, type Countdown, type CountdownEvent } from '../core';

interface Props {
  heading: string;
  items: Countdown[];
  onEdit: (event: CountdownEvent) => void;
}

export function CountdownList({ heading, items, onEdit }: Props) {
  if (items.length === 0) return null;
  return (
    <section>
      <h2>{heading}</h2>
      <ul className="list">
        {items.map(({ event, targetDate, status, days }) => (
          <li key={event.id}>
            <button className={`row row-${status}`} onClick={() => onEdit(event)}>
              <span className="row-text">
                <span className="row-title">{event.title}</span>
                <span className="row-date">
                  {formatDate(targetDate)}
                  {event.repeatsYearly && '，每年'}
                </span>
              </span>
              <span className="row-count">
                {status === 'today' ? (
                  '今天'
                ) : (
                  <>
                    <small>{status === 'past' ? '已過' : '還有'}</small>
                    <strong>{days}</strong>
                    <small>天</small>
                  </>
                )}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
