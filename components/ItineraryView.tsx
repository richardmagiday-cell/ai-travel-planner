'use client';

import { useState } from 'react';
import { formatMoney } from '@/lib/trip/request';
import type { Trip } from '@/lib/trip/trip';
import BudgetBreakdown from './BudgetBreakdown';
import DayCard from './DayCard';
import TripMap from './TripMap';

type Props = { trip: Trip; actions?: React.ReactNode };

export default function ItineraryView({ trip, actions }: Props) {
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const { request } = trip;
  const city = trip.destination.name;

  function showOnMap(dayNumber: number) {
    setSelectedDay(dayNumber);
    document.getElementById('trip-map')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  return (
    <div className="itinerary">
      <header className="card trip-header">
        <div className="trip-title-row">
          <div>
            {trip.isSample && <span className="sample-badge">Sample itinerary</span>}
            <h1>{trip.title}</h1>
          </div>
          {actions && <div className="trip-actions no-print">{actions}</div>}
        </div>
        <p className="summary">{trip.summary}</p>
        <ul className="trip-facts">
          <li>📍 {[trip.destination.name, trip.destination.country].filter(Boolean).join(', ')}</li>
          <li>🗓️ {request.days} {request.days === 1 ? 'day' : 'days'}</li>
          <li>👥 {request.travelers} {request.travelers === 1 ? 'traveler' : 'travelers'}</li>
          <li>💰 {formatMoney(request.budget, request.currency)} budget</li>
          <li>🚶 {request.pace} pace</li>
          {request.interests.length > 0 && <li>❤️ {request.interests.join(', ')}</li>}
        </ul>
        {trip.warnings.length > 0 && (
          <div className="notice" role="note">
            <ul>
              {trip.warnings.map((w) => <li key={w}>{w}</li>)}
            </ul>
          </div>
        )}
      </header>

      <div className="itinerary-grid">
        <div className="days">
          {trip.days.map((day) => (
            <DayCard
              key={day.dayNumber}
              day={day}
              city={city}
              currency={request.currency}
              highlighted={highlighted}
              onHighlight={setHighlighted}
              onShowOnMap={showOnMap}
            />
          ))}
        </div>

        <aside className="sidebar">
          <div id="trip-map">
            <TripMap
              trip={trip}
              selectedDay={selectedDay}
              onSelectDay={setSelectedDay}
              highlighted={highlighted}
              onHighlight={setHighlighted}
            />
          </div>
          <BudgetBreakdown budget={trip.budget} currency={request.currency} />

          <section className="card">
            <h2>Where to stay</h2>
            <p>
              <strong>{trip.lodging.area}</strong>: {trip.lodging.suggestion.toLowerCase()}
            </p>
            <p className="muted">≈ {formatMoney(trip.lodging.nightlyCost, request.currency)} per night for the group</p>
          </section>

          {trip.localTips.length > 0 && (
            <section className="card">
              <h2>Local tips</h2>
              <ul className="tips">
                {trip.localTips.map((tip) => <li key={tip}>{tip}</li>)}
              </ul>
            </section>
          )}

          {trip.packingList.length > 0 && (
            <section className="card">
              <h2>Pack</h2>
              <ul className="packing">
                {trip.packingList.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
