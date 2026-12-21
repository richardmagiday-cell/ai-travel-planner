export type LatLng = { lat: number; lng: number };

const EARTH_RADIUS_KM = 6371;
const toRad = (deg: number) => (deg * Math.PI) / 180;

/** Great-circle distance between two points in kilometres (haversine formula). */
export function distanceKm(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** A usable coordinate: finite, in range, and not the (0, 0) "null island" placeholder. */
export function isValidLatLng(p: { lat: unknown; lng: unknown }): p is LatLng {
  const { lat, lng } = p;
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180 &&
    !(lat === 0 && lng === 0)
  );
}

/** Google Maps search link for a place. Always accurate, even when coordinates aren't. */
export function mapsSearchUrl(name: string, address: string, city: string): string {
  const query = [name, address, city].filter(Boolean).join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

// Google Maps directions links accept an origin, a destination and up to 9 waypoints.
const MAX_WAYPOINTS = 9;

/** Google Maps directions link visiting the stops in order, or null with fewer than two stops. */
export function directionsUrl(stops: { name: string; address: string }[], city: string): string | null {
  if (stops.length < 2) return null;
  const q = (s: { name: string; address: string }) => [s.name, s.address, city].filter(Boolean).join(', ');
  const route = stops.slice(0, MAX_WAYPOINTS + 2);
  const params = new URLSearchParams({ api: '1', origin: q(route[0]), destination: q(route[route.length - 1]) });
  const waypoints = route.slice(1, -1).map(q);
  if (waypoints.length > 0) params.set('waypoints', waypoints.join('|'));
  return `https://www.google.com/maps/dir/?${params}`;
}
