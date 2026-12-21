import { describe, expect, it } from 'vitest';
import { deleteTrip, getTrip, loadTrips, MAX_SAVED_TRIPS, saveTrip } from '../lib/storage';
import { sampleTrip } from '../lib/trip/sample';

/** Minimal in-memory Storage for tests. */
function memoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() { return data.size; },
    clear: () => data.clear(),
    getItem: (k) => data.get(k) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (k) => void data.delete(k),
    setItem: (k, v) => void data.set(k, String(v)),
  };
}

const trip = (id: string) => ({ ...sampleTrip(), id, isSample: false });

describe('saved trips', () => {
  it('saves newest first and replaces trips with the same id', () => {
    const s = memoryStorage();
    saveTrip(trip('a'), s);
    saveTrip(trip('b'), s);
    saveTrip({ ...trip('a'), title: 'Updated' }, s);
    expect(loadTrips(s).map((t) => t.id)).toEqual(['a', 'b']);
    expect(getTrip('a', s)?.title).toBe('Updated');
  });

  it('caps the number of saved trips', () => {
    const s = memoryStorage();
    for (let i = 0; i < MAX_SAVED_TRIPS + 3; i++) saveTrip(trip(String(i)), s);
    expect(loadTrips(s)).toHaveLength(MAX_SAVED_TRIPS);
  });

  it('deletes trips', () => {
    const s = memoryStorage();
    saveTrip(trip('a'), s);
    expect(deleteTrip('a', s)).toEqual([]);
    expect(getTrip('a', s)).toBeNull();
  });

  it('survives corrupted storage', () => {
    const s = memoryStorage();
    s.setItem('ai-travel-planner:trips:v1', '{not json');
    expect(loadTrips(s)).toEqual([]);
    s.setItem('ai-travel-planner:trips:v1', JSON.stringify([{ id: 1 }, trip('ok')]));
    expect(loadTrips(s).map((t) => t.id)).toEqual(['ok']);
  });
});
