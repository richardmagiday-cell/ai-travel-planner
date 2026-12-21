'use client';

import { directionsUrl, mapsSearchUrl } from '@/lib/geo';
import { formatMoney } from '@/lib/trip/request';
import type { CATEGORIES } from '@/lib/trip/schema';
import type { PlannedDay } from '@/lib/trip/trip';

const ICONS: Record<(typeof CATEGORIES)[number], string> = {
  sightseeing: '📸',
  food: '🍽️',
  culture: '🏛️',
  nature: '🌳',
  nightlife: '🌙',
  shopping: '🛍️',
  adventure: '🧗',
  relaxation: '🧘',
  transport: '🚋',
};

type Props = {
  day: PlannedDay;
  city: string;
  currency: string;
  highlighted: string | null;
  onHighlight: (key: string | null) => void;
  onShowOnMap: (dayNumber: number) => void;
};

function formatDuration(minutes: number) {
  if (minutes <= 0) return null;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h && m ? `${h}h ${m}m` : h ? `${h}h` : `${m}m`;
}

function formatDate(iso: string) {
  return new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${iso}T00:00:00Z`),
  );
}

export default function DayCard({ day, city, currency, highlighted, onHighlight, onShowOnMap }: Props) {
  const route = directionsUrl(day.activities.map((a) => a.location), city);

  return (
    <article className="card day" id={`day-${day.dayNumber}`}>
      <header className="day-head">
        <div>
          <span className="day-label">
            Day {day.dayNumber}
            {day.date && <> · {formatDate(day.date)}</>}
          </span>
          <h3>{day.title}</h3>
          <span className="muted">{day.neighborhood}</span>
        </div>
        <div className="day-meta">
          <strong>{formatMoney(day.cost, currency)}</strong>
          <div className="day-links no-print">
            <button type="button" className="link-button" onClick={() => onShowOnMap(day.dayNumber)}>
              Show on map
            </button>
            {route && (
              <a href={route} target="_blank" rel="noreferrer">
                Route ↗
              </a>
            )}
          </div>
        </div>
      </header>

      <ol className="timeline">
        {day.activities.map((a, i) => {
          const key = `${day.dayNumber}-${i}`;
          const duration = formatDuration(a.durationMinutes);
          return (
            <li
              key={key}
              className={highlighted === key ? 'highlighted' : undefined}
              onMouseEnter={() => onHighlight(key)}
              onMouseLeave={() => onHighlight(null)}
            >
              <span className="time">{a.time}</span>
              <span className="dot" aria-hidden="true">{i + 1}</span>
              <div className="activity">
                <div className="activity-head">
                  <h4>
                    <span aria-hidden="true">{ICONS[a.category] ?? '📍'} </span>
                    {a.name}
                  </h4>
                  <span className="cost">{a.estimatedCost > 0 ? formatMoney(a.estimatedCost, currency) : 'Free'}</span>
                </div>
                <p>{a.description}</p>
                {a.tip && <p className="tip">💡 {a.tip}</p>}
                <p className="activity-meta muted">
                  <span className="category">{a.category}</span>
                  {duration && <> · {duration}</>}
                  {a.location.address && <> · {a.location.address}</>}
                  {' · '}
                  <a className="no-print" href={mapsSearchUrl(a.location.name, a.location.address, city)} target="_blank" rel="noreferrer">
                    Google Maps ↗
                  </a>
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </article>
  );
}
