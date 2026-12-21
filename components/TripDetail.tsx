'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { deleteTrip, getTrip } from '@/lib/storage';
import { sampleTrip } from '@/lib/trip/sample';
import type { Trip } from '@/lib/trip/trip';
import ItineraryView from './ItineraryView';

const SAMPLE_ID = 'sample-lisbon';

export default function TripDetail({ id }: { id: string }) {
  const router = useRouter();
  const [trip, setTrip] = useState<Trip | null | undefined>(undefined);

  useEffect(() => {
    setTrip(id === SAMPLE_ID ? sampleTrip() : getTrip(id));
  }, [id]);

  useEffect(() => {
    if (trip) document.title = `${trip.title} · AI Travel Planner`;
  }, [trip]);

  if (trip === undefined) return <p className="muted">Loading trip…</p>;

  if (trip === null) {
    return (
      <div className="card empty">
        <h1>Trip not found</h1>
        <p>Saved trips live in this browser only, so a trip planned on another device won’t appear here.</p>
        <Link href="/trips" className="button">Your saved trips</Link>
      </div>
    );
  }

  function remove() {
    if (!trip || !window.confirm(`Delete “${trip.title}”?`)) return;
    deleteTrip(trip.id);
    router.push('/trips');
  }

  return (
    <ItineraryView
      trip={trip}
      actions={
        <>
          <button type="button" className="button secondary small" onClick={() => window.print()}>
            🖨️ Print
          </button>
          {!trip.isSample && (
            <button type="button" className="button secondary small danger" onClick={remove}>
              Delete
            </button>
          )}
          <Link href="/" className="button small">
            Plan another
          </Link>
        </>
      }
    />
  );
}
