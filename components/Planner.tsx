'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { saveTrip } from '@/lib/storage';
import type { TripRequest } from '@/lib/trip/request';
import type { Trip } from '@/lib/trip/trip';
import LoadingState from './LoadingState';
import TripForm from './TripForm';

export default function Planner({ plannerReady }: { plannerReady: boolean }) {
  const router = useRouter();
  const [pending, setPending] = useState<TripRequest | null>(null);
  const [lastRequest, setLastRequest] = useState<TripRequest | undefined>();
  const [error, setError] = useState<string | null>(null);

  async function plan(request: TripRequest) {
    setError(null);
    setPending(request);
    setLastRequest(request);
    try {
      const res = await fetch('/api/itinerary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });
      const data = (await res.json().catch(() => ({}))) as { trip?: Trip; error?: string };
      if (!res.ok || !data.trip) throw new Error(data.error ?? `Planning failed (HTTP ${res.status}).`);

      saveTrip(data.trip);
      router.push(`/trips/${data.trip.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Planning failed. Please try again.');
      setPending(null);
    }
  }

  if (pending) return <LoadingState destination={pending.destination} />;

  return (
    <>
      <section className="hero">
        <h1>Your next trip, planned in a minute</h1>
        <p>
          Tell us where you’re going and what you can spend. You’ll get a day-by-day itinerary with real places, a map
          and a budget breakdown.
        </p>
      </section>

      {!plannerReady && (
        <p className="notice planner-off">
          The AI planner isn’t configured on this server (no <code>OPENAI_API_KEY</code>).{' '}
          <button type="button" className="link-button" onClick={() => router.push('/trips/sample-lisbon')}>
            Explore the sample Lisbon trip
          </button>{' '}
          to see what an itinerary looks like.
        </p>
      )}

      {error && (
        <p className="error-box planner-error" role="alert">
          {error}
        </p>
      )}

      <TripForm onSubmit={plan} busy={!!pending} initial={lastRequest} />

      <p className="sample-link">
        Just looking?{' '}
        <button type="button" className="link-button" onClick={() => router.push('/trips/sample-lisbon')}>
          See a sample 3-day Lisbon itinerary
        </button>
      </p>
    </>
  );
}
