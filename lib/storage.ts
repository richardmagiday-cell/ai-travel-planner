import type { Trip } from './trip/trip';

// Saved trips live in the browser's localStorage, so no account or database is needed.
const KEY = 'ai-travel-planner:trips:v1';
export const MAX_SAVED_TRIPS = 25;

function isTrip(value: unknown): value is Trip {
  const t = value as Trip;
  return !!t && typeof t.id === 'string' && typeof t.title === 'string' && Array.isArray(t.days) && !!t.budget;
}

export function loadTrips(storage: Storage = localStorage): Trip[] {
  try {
    const parsed: unknown = JSON.parse(storage.getItem(KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter(isTrip) : [];
  } catch {
    return []; // corrupted or blocked storage shouldn't break the app
  }
}

function write(trips: Trip[], storage: Storage) {
  storage.setItem(KEY, JSON.stringify(trips));
}

/** Save (or replace) a trip, newest first, keeping at most MAX_SAVED_TRIPS. */
export function saveTrip(trip: Trip, storage: Storage = localStorage): Trip[] {
  const trips = [trip, ...loadTrips(storage).filter((t) => t.id !== trip.id)].slice(0, MAX_SAVED_TRIPS);
  write(trips, storage);
  return trips;
}

export function deleteTrip(id: string, storage: Storage = localStorage): Trip[] {
  const trips = loadTrips(storage).filter((t) => t.id !== id);
  write(trips, storage);
  return trips;
}

export function getTrip(id: string, storage: Storage = localStorage): Trip | null {
  return loadTrips(storage).find((t) => t.id === id) ?? null;
}
