import { describe, expect, it } from 'vitest';
import { directionsUrl, distanceKm, isValidLatLng, mapsSearchUrl } from '../lib/geo';
import { formatMoney, parseTripRequest, type TripRequest } from '../lib/trip/request';
import type { ItineraryDraft } from '../lib/trip/schema';
import { sampleTrip } from '../lib/trip/sample';
import { addDays, finalizeTrip } from '../lib/trip/trip';

const LISBON = { lat: 38.7223, lng: -9.1393 };

function request(overrides: Partial<TripRequest> = {}): TripRequest {
  return {
    destination: 'Lisbon', startDate: '2027-05-01', days: 2, budget: 1000, currency: 'EUR',
    travelers: 2, interests: ['food'], pace: 'balanced', notes: '', ...overrides,
  };
}

function activity(name: string, time: string, cost: number, category: ItineraryDraft['days'][0]['activities'][0]['category'] = 'sightseeing', pos = LISBON) {
  return {
    time, name, description: 'x', category, durationMinutes: 90, estimatedCost: cost, tip: null,
    location: { name, address: 'Lisbon', lat: pos.lat, lng: pos.lng },
  };
}

function draft(overrides: Partial<ItineraryDraft> = {}): ItineraryDraft {
  return {
    tripTitle: 'Lisbon', summary: 's',
    destination: { name: 'Lisbon', country: 'Portugal', ...LISBON },
    lodging: { suggestion: 'Guesthouse', area: 'Alfama', nightlyCost: 120 },
    dailyTransportCost: 10,
    days: [
      { title: 'Day 1', neighborhood: 'Alfama', activities: [activity('Lunch', '13:00', 40, 'food'), activity('Castle', '9:30', 30)] },
      { title: 'Day 2', neighborhood: 'Belém', activities: [activity('Tram', '10:00', 6, 'transport'), activity('Tower', '11:00', 20)] },
    ],
    localTips: ['a'], packingList: ['b'],
    ...overrides,
  };
}

const meta = { id: 't1', createdAt: '2027-01-01T00:00:00.000Z' };

describe('geo helpers', () => {
  it('measures distances', () => {
    expect(distanceKm(LISBON, { lat: 41.1579, lng: -8.6291 })).toBeCloseTo(274, -1); // Lisbon → Porto
    expect(distanceKm(LISBON, LISBON)).toBe(0);
  });

  it('rejects placeholder and out-of-range coordinates', () => {
    expect(isValidLatLng({ lat: 0, lng: 0 })).toBe(false);
    expect(isValidLatLng({ lat: 91, lng: 0 })).toBe(false);
    expect(isValidLatLng({ lat: Number.NaN, lng: 1 })).toBe(false);
    expect(isValidLatLng(LISBON)).toBe(true);
  });

  it('builds Google Maps search links', () => {
    expect(mapsSearchUrl('Belém Tower', 'Av. Brasília', 'Lisbon')).toBe(
      'https://www.google.com/maps/search/?api=1&query=Bel%C3%A9m%20Tower%2C%20Av.%20Bras%C3%ADlia%2C%20Lisbon',
    );
  });
});

describe('directionsUrl', () => {
  const stop = (name: string) => ({ name, address: '' });

  it('routes through stops in order', () => {
    const url = new URL(directionsUrl([stop('A'), stop('B'), stop('C')], 'Lisbon')!);
    expect(url.searchParams.get('origin')).toBe('A, Lisbon');
    expect(url.searchParams.get('waypoints')).toBe('B, Lisbon');
    expect(url.searchParams.get('destination')).toBe('C, Lisbon');
  });

  it('needs two stops and caps waypoints at nine', () => {
    expect(directionsUrl([stop('A')], 'X')).toBeNull();
    const many = Array.from({ length: 15 }, (_, i) => stop(`S${i}`));
    const url = new URL(directionsUrl(many, 'X')!);
    expect(url.searchParams.get('waypoints')!.split('|')).toHaveLength(9);
    expect(url.searchParams.get('destination')).toBe('S10, X');
  });
});

describe('parseTripRequest', () => {
  it('applies defaults and coerces numbers from form strings', () => {
    const result = parseTripRequest({ destination: '  Kyoto ', days: '4', budget: '2500' });
    expect(result).toEqual({
      ok: true,
      data: { destination: 'Kyoto', startDate: null, days: 4, budget: 2500, currency: 'USD', travelers: 1, interests: [], pace: 'balanced', notes: '' },
    });
  });

  it('reports the first problem with its field name', () => {
    expect(parseTripRequest({ destination: 'K', days: 3, budget: 100 })).toMatchObject({ ok: false, error: expect.stringMatching(/^destination/) });
    expect(parseTripRequest({ destination: 'Kyoto', days: 30, budget: 100 })).toMatchObject({ ok: false, error: expect.stringMatching(/up to 7 days/) });
    expect(parseTripRequest({ destination: 'Kyoto', days: 3, budget: 100, interests: ['hacking'] })).toMatchObject({ ok: false });
    expect(parseTripRequest({ destination: 'Kyoto', days: 3, budget: 100, startDate: '2027-02-30x' })).toMatchObject({ ok: false });
  });
});

describe('finalizeTrip', () => {
  it('adds dates and sorts activities by time, including unpadded times', () => {
    const trip = finalizeTrip(draft(), request(), meta);
    expect(trip.days.map((d) => d.date)).toEqual(['2027-05-01', '2027-05-02']);
    expect(trip.days[0].activities.map((a) => a.name)).toEqual(['Castle', 'Lunch']);
  });

  it('recomputes the budget instead of trusting the model', () => {
    const trip = finalizeTrip(draft(), request(), meta);
    expect(trip.budget).toEqual({
      lodging: 120, // 1 night for a 2-day trip
      food: 40,
      activities: 50,
      transport: 26, // 2 days × 10 + 6 tram
      total: 236,
      budget: 1000,
      remaining: 764,
      perPerson: 118,
      nights: 1,
    });
    expect(trip.days[0].cost).toBe(70);
    expect(trip.warnings).toEqual([]);
  });

  it('trims extra days and warns about missing ones', () => {
    expect(finalizeTrip(draft(), request({ days: 1 }), meta).days).toHaveLength(1);
    const short = finalizeTrip(draft(), request({ days: 3 }), meta);
    expect(short.warnings[0]).toMatch(/2 of the 3 days/);
  });

  it('drops coordinates that are invalid or far from the destination', () => {
    const porto = { lat: 41.1579, lng: -8.6291 };
    const d = draft({
      days: [{ title: 'x', neighborhood: 'y', activities: [activity('Far', '10:00', 0, 'sightseeing', porto), activity('Null island', '11:00', 0, 'sightseeing', { lat: 0, lng: 0 })] }],
    });
    const trip = finalizeTrip(d, request({ days: 1 }), meta);
    expect(trip.days[0].activities.every((a) => a.location.position === null)).toBe(true);
    expect(trip.warnings.join(' ')).toMatch(/2 places couldn’t be placed/);
  });

  it('cleans negative or non-finite costs and flags plans over budget', () => {
    const d = draft({
      lodging: { suggestion: 'Hotel', area: 'Chiado', nightlyCost: 1200 },
      days: [{ title: 'x', neighborhood: 'y', activities: [activity('Free walk', '10:00', -5), activity('Oops', '12:00', Number.NaN)] }, draft().days[1]],
    });
    const trip = finalizeTrip(d, request(), meta);
    expect(trip.days[0].cost).toBe(0);
    expect(trip.budget.total).toBe(1200 + 20 + 6 + 20);
    expect(trip.warnings.join(' ')).toMatch(/over your budget/);
  });

  it('has no dates when no start date was given and no lodging for day trips', () => {
    const trip = finalizeTrip(draft(), request({ startDate: null, days: 1 }), meta);
    expect(trip.days[0].date).toBeNull();
    expect(trip.budget.lodging).toBe(0);
  });
});

describe('small helpers', () => {
  it('adds days across month ends', () => {
    expect(addDays('2027-02-27', 2)).toBe('2027-03-01');
  });

  it('formats money per currency', () => {
    expect(formatMoney(1234.5, 'USD')).toBe('$1,235');
    expect(formatMoney(12.5, 'EUR')).toBe('€12.50');
    expect(formatMoney(40, 'EUR')).toBe('€40');
    expect(formatMoney(5000, 'JPY')).toBe('¥5,000');
  });
});

describe('sample trip', () => {
  it('is internally consistent', () => {
    const trip = sampleTrip();
    expect(trip.days).toHaveLength(3);
    expect(trip.warnings).toEqual([]);
    expect(trip.days.flatMap((d) => d.activities).every((a) => a.location.position !== null)).toBe(true);
    expect(trip.budget.total).toBeLessThanOrEqual(trip.budget.budget);
  });
});
