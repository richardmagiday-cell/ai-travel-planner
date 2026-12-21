import { distanceKm, isValidLatLng, type LatLng } from '../geo';
import type { TripRequest } from './request';
import type { Activity, ItineraryDraft } from './schema';

// Model-suggested coordinates are usually right for well-known places but occasionally way off.
// Anything farther than this from the destination is treated as unknown rather than plotted.
export const MAX_DISTANCE_KM = 150;
// Flag plans that overshoot the budget by more than this fraction.
const OVER_BUDGET_TOLERANCE = 0.1;

export type PlannedActivity = Omit<Activity, 'location'> & {
  location: { name: string; address: string; position: LatLng | null };
};

export type PlannedDay = {
  dayNumber: number;
  date: string | null;
  title: string;
  neighborhood: string;
  activities: PlannedActivity[];
  cost: number;
};

export type BudgetBreakdown = {
  lodging: number;
  food: number;
  activities: number;
  transport: number;
  total: number;
  budget: number;
  remaining: number;
  perPerson: number;
  nights: number;
};

export type Trip = {
  id: string;
  createdAt: string;
  request: TripRequest;
  title: string;
  summary: string;
  destination: { name: string; country: string; position: LatLng | null };
  lodging: ItineraryDraft['lodging'];
  dailyTransportCost: number;
  days: PlannedDay[];
  localTips: string[];
  packingList: string[];
  budget: BudgetBreakdown;
  warnings: string[];
  isSample?: boolean;
};

export function addDays(isoDay: string, n: number): string {
  const d = new Date(`${isoDay}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Non-negative money rounded to cents; garbage becomes 0. */
function money(value: number): number {
  return Number.isFinite(value) && value > 0 ? Math.round(value * 100) / 100 : 0;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

function timeKey(time: string): string {
  return /^\d{1,2}:\d{2}$/.test(time) ? time.padStart(5, '0') : '99:99';
}

/**
 * Turn the model's draft into a trip we can trust: trim to the requested number of days,
 * attach dates, sort activities by time, drop implausible coordinates and recompute every
 * total ourselves instead of relying on the model's arithmetic.
 */
export function finalizeTrip(
  draft: ItineraryDraft,
  request: TripRequest,
  meta: { id: string; createdAt: string },
): Trip {
  const warnings: string[] = [];
  const center = isValidLatLng(draft.destination) ? { lat: draft.destination.lat, lng: draft.destination.lng } : null;
  let droppedPins = 0;

  const placePosition = (loc: { lat: number; lng: number }): LatLng | null => {
    if (!isValidLatLng(loc)) {
      droppedPins++;
      return null;
    }
    if (center && distanceKm(center, loc) > MAX_DISTANCE_KM) {
      droppedPins++;
      return null;
    }
    return { lat: loc.lat, lng: loc.lng };
  };

  const days: PlannedDay[] = draft.days.slice(0, request.days).map((day, i) => {
    const activities: PlannedActivity[] = [...day.activities]
      .sort((a, b) => timeKey(a.time).localeCompare(timeKey(b.time)))
      .map((a) => ({
        ...a,
        estimatedCost: money(a.estimatedCost),
        durationMinutes: Math.min(Math.max(Math.round(a.durationMinutes) || 0, 0), 12 * 60),
        location: {
          name: a.location.name,
          address: a.location.address,
          position: placePosition(a.location),
        },
      }));

    return {
      dayNumber: i + 1,
      date: request.startDate ? addDays(request.startDate, i) : null,
      title: day.title,
      neighborhood: day.neighborhood,
      activities,
      cost: round2(activities.reduce((sum, a) => sum + a.estimatedCost, 0)),
    };
  });

  if (days.length < request.days) {
    warnings.push(`The planner returned ${days.length} of the ${request.days} days you asked for.`);
  }
  if (droppedPins > 0) {
    warnings.push(
      `${droppedPins} place${droppedPins === 1 ? '' : 's'} couldn’t be placed on the map. Use the Google Maps links instead.`,
    );
  }

  const all = days.flatMap((d) => d.activities);
  const sumOf = (pred: (a: PlannedActivity) => boolean) => all.filter(pred).reduce((s, a) => s + a.estimatedCost, 0);

  const nights = Math.max(request.days - 1, 0);
  const lodging = round2(money(draft.lodging.nightlyCost) * nights);
  const food = round2(sumOf((a) => a.category === 'food'));
  const transport = round2(money(draft.dailyTransportCost) * days.length + sumOf((a) => a.category === 'transport'));
  const activities = round2(sumOf((a) => a.category !== 'food' && a.category !== 'transport'));
  const total = round2(lodging + food + transport + activities);

  if (total > request.budget * (1 + OVER_BUDGET_TOLERANCE)) {
    const over = Math.round(((total - request.budget) / request.budget) * 100);
    warnings.push(`This plan is about ${over}% over your budget. Try fewer paid activities or cheaper lodging.`);
  }

  return {
    id: meta.id,
    createdAt: meta.createdAt,
    request,
    title: draft.tripTitle,
    summary: draft.summary,
    destination: { name: draft.destination.name, country: draft.destination.country, position: center },
    lodging: { ...draft.lodging, nightlyCost: money(draft.lodging.nightlyCost) },
    dailyTransportCost: money(draft.dailyTransportCost),
    days,
    localTips: draft.localTips.slice(0, 6),
    packingList: draft.packingList.slice(0, 10),
    budget: {
      lodging,
      food,
      activities,
      transport,
      total,
      budget: request.budget,
      remaining: round2(request.budget - total),
      perPerson: round2(total / request.travelers),
      nights,
    },
    warnings,
  };
}
