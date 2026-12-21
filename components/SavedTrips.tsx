'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { deleteTrip, loadTrips } from '@/lib/storage';
import { formatMoney } from '@/lib/trip/request';
import type { Trip } from '@/lib/trip/trip';

export default function SavedTrips() {
  const [trips, setTrips] = useState<Trip[] | null>(null);

  useEffect(() => {
    setTrips(loadTrips());
    // Stay in sync if trips are saved or deleted in another tab.
    const onStorage = () => setTrips(loadTrips());
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  function remove(trip: Trip) {
    if (window.confirm(`Delete “${trip.title}”?`)) setTrips(deleteTrip(trip.id));
  }

  if (trips === null) return <p className="muted">Loading saved trips…</p>;

  if (trips.length === 0) {
    return (
      <div className="card empty">
        <p>No saved trips yet. Every itinerary you plan is saved here automatically, on this device only.</p>
        <Link href="/" className="button">Plan a trip</Link>{' '}
        <Link href="/trips/sample-lisbon" className="button secondary">View the sample trip</Link>
      </div>
    );
  }

  return (
    <ul className="trip-list">
      {trips.map((trip) => (
        <li key={trip.id} className="card trip-item">
          <Link href={`/trips/${trip.id}`} className="trip-item-link">
            <h2>{trip.title}</h2>
            <p className="muted">
              📍 {trip.destination.name} · {trip.request.days} {trip.request.days === 1 ? 'day' : 'days'} ·{' '}
              {formatMoney(trip.budget.total, trip.request.currency)} est.
            </p>
            <p className="muted small">
              Planned {new Date(trip.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}
            </p>
          </Link>
          <button type="button" className="button secondary small danger" onClick={() => remove(trip)}>
            Delete
          </button>
        </li>
      ))}
    </ul>
  );
}
