'use client';

import { AdvancedMarker, APIProvider, Map, Pin, useMap } from '@vis.gl/react-google-maps';
import { useEffect, useMemo } from 'react';
import { MAP_ID, MAPS_API_KEY } from '@/lib/config';
import type { LatLng } from '@/lib/geo';
import type { Trip } from '@/lib/trip/trip';

type Props = {
  trip: Trip;
  selectedDay: number | null;
  onSelectDay: (day: number | null) => void;
  highlighted: string | null;
  onHighlight: (key: string | null) => void;
};

type MapPoint = { key: string; position: LatLng; name: string; glyph: string; dayNumber: number };

/** Zoom the map to fit the visible stops whenever they change. */
function FitBounds({ points, fallback }: { points: MapPoint[]; fallback: LatLng | null }) {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    if (points.length === 0) {
      if (fallback) {
        map.setCenter(fallback);
        map.setZoom(12);
      }
      return;
    }
    if (points.length === 1) {
      map.setCenter(points[0].position);
      map.setZoom(15);
      return;
    }
    const bounds = new google.maps.LatLngBounds();
    points.forEach((p) => bounds.extend(p.position));
    map.fitBounds(bounds, 48);
  }, [map, points, fallback]);
  return null;
}

export default function TripMap({ trip, selectedDay, onSelectDay, highlighted, onHighlight }: Props) {
  const points = useMemo<MapPoint[]>(
    () =>
      trip.days
        .filter((d) => selectedDay === null || d.dayNumber === selectedDay)
        .flatMap((d) =>
          d.activities.flatMap((a, i) =>
            a.location.position
              ? [{
                  key: `${d.dayNumber}-${i}`,
                  position: a.location.position,
                  name: a.name,
                  // In the single-day view pins show the stop order; in the overview, the day.
                  glyph: selectedDay === null ? `D${d.dayNumber}` : String(i + 1),
                  dayNumber: d.dayNumber,
                }]
              : [],
          ),
        ),
    [trip, selectedDay],
  );

  const tabs = (
    <div className="map-tabs no-print" role="tablist" aria-label="Show on map">
      <button type="button" role="tab" aria-selected={selectedDay === null} onClick={() => onSelectDay(null)}>
        All days
      </button>
      {trip.days.map((d) => (
        <button
          key={d.dayNumber}
          type="button"
          role="tab"
          aria-selected={selectedDay === d.dayNumber}
          onClick={() => onSelectDay(d.dayNumber)}
        >
          Day {d.dayNumber}
        </button>
      ))}
    </div>
  );

  if (!MAPS_API_KEY) {
    return (
      <section className="card map-card no-print">
        {tabs}
        <div className="map-placeholder">
          <span aria-hidden="true">🗺️</span>
          <p>
            <strong>Map preview unavailable</strong>
            <br />
            Add <code>NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code> to <code>.env.local</code> to see your stops on a map.
            Each stop still has a Google Maps link.
          </p>
          <p className="muted">{points.length} mapped stops {selectedDay ? `on day ${selectedDay}` : 'in this trip'}</p>
        </div>
      </section>
    );
  }

  return (
    <section className="card map-card no-print">
      {tabs}
      <APIProvider apiKey={MAPS_API_KEY}>
        <Map
          className="map"
          mapId={MAP_ID}
          defaultCenter={trip.destination.position ?? { lat: 20, lng: 0 }}
          defaultZoom={12}
          gestureHandling="cooperative"
          clickableIcons={false}
        >
          <FitBounds points={points} fallback={trip.destination.position} />
          {points.map((p) => {
            const active = highlighted === p.key;
            return (
              <AdvancedMarker
                key={p.key}
                position={p.position}
                title={`Day ${p.dayNumber}: ${p.name}`}
                zIndex={active ? 100 : 1}
                onMouseEnter={() => onHighlight(p.key)}
                onMouseLeave={() => onHighlight(null)}
                onClick={() => document.getElementById(`day-${p.dayNumber}`)?.scrollIntoView({ behavior: 'smooth' })}
              >
                <Pin
                  background={active ? '#e4572e' : '#0f766e'}
                  borderColor="#ffffff"
                  glyph={p.glyph}
                  glyphColor="#ffffff"
                  scale={active ? 1.25 : 1}
                />
              </AdvancedMarker>
            );
          })}
        </Map>
      </APIProvider>
    </section>
  );
}
