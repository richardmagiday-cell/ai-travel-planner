'use client';

import { useState } from 'react';
import { CURRENCIES, INTERESTS, MAX_DAYS, PACES, type TripRequest } from '@/lib/trip/request';

type Props = {
  onSubmit: (request: TripRequest) => void;
  busy: boolean;
  initial?: Partial<TripRequest>;
};

const PACE_HELP: Record<TripRequest['pace'], string> = {
  relaxed: 'Slow mornings, 3–4 stops a day',
  balanced: 'A good mix, 4–6 stops a day',
  packed: 'See it all, 6–8 stops a day',
};

function todayIso() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

export default function TripForm({ onSubmit, busy, initial }: Props) {
  const [destination, setDestination] = useState(initial?.destination ?? '');
  const [startDate, setStartDate] = useState(initial?.startDate ?? '');
  const [days, setDays] = useState(initial?.days ?? 3);
  const [budget, setBudget] = useState(String(initial?.budget ?? 1500));
  const [currency, setCurrency] = useState<TripRequest['currency']>(initial?.currency ?? 'USD');
  const [travelers, setTravelers] = useState(initial?.travelers ?? 2);
  const [interests, setInterests] = useState<TripRequest['interests']>(initial?.interests ?? ['food', 'history']);
  const [pace, setPace] = useState<TripRequest['pace']>(initial?.pace ?? 'balanced');
  const [notes, setNotes] = useState(initial?.notes ?? '');

  function toggleInterest(interest: TripRequest['interests'][number]) {
    setInterests((current) =>
      current.includes(interest) ? current.filter((i) => i !== interest) : [...current, interest],
    );
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    onSubmit({
      destination: destination.trim(),
      startDate: startDate || null,
      days,
      budget: Number(budget),
      currency,
      travelers,
      interests,
      pace,
      notes: notes.trim(),
    });
  }

  return (
    <form className="card trip-form" onSubmit={handleSubmit}>
      <div className="field wide">
        <label htmlFor="destination">Where to?</label>
        <input
          id="destination"
          value={destination}
          onChange={(e) => setDestination(e.target.value)}
          placeholder="e.g. Kyoto, Japan"
          required
          minLength={2}
          maxLength={80}
          autoComplete="off"
        />
      </div>

      <div className="field">
        <label htmlFor="startDate">
          Start date <span className="muted">(optional)</span>
        </label>
        <input id="startDate" type="date" value={startDate} min={todayIso()} onChange={(e) => setStartDate(e.target.value)} />
      </div>

      <div className="field">
        <label htmlFor="days">Days</label>
        <select id="days" value={days} onChange={(e) => setDays(Number(e.target.value))}>
          {Array.from({ length: MAX_DAYS }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {n} {n === 1 ? 'day' : 'days'}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="budget">Total budget</label>
        <div className="input-group">
          <input
            id="budget"
            type="number"
            inputMode="decimal"
            min={1}
            max={1_000_000}
            step="any"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            required
          />
          <label htmlFor="currency" className="sr-only">Currency</label>
          <select id="currency" value={currency} onChange={(e) => setCurrency(e.target.value as TripRequest['currency'])}>
            {CURRENCIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="field">
        <label htmlFor="travelers">Travelers</label>
        <input
          id="travelers"
          type="number"
          min={1}
          max={12}
          value={travelers}
          onChange={(e) => setTravelers(Math.min(12, Math.max(1, Number(e.target.value) || 1)))}
        />
      </div>

      <fieldset className="field wide">
        <legend>Interests</legend>
        <div className="chips">
          {INTERESTS.map((interest) => (
            <label key={interest} className={`chip ${interests.includes(interest) ? 'on' : ''}`}>
              <input type="checkbox" checked={interests.includes(interest)} onChange={() => toggleInterest(interest)} />
              {interest}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="field wide">
        <legend>Pace</legend>
        <div className="segmented">
          {PACES.map((p) => (
            <label key={p} className={pace === p ? 'on' : ''}>
              <input type="radio" name="pace" value={p} checked={pace === p} onChange={() => setPace(p)} />
              <strong>{p}</strong>
              <span className="muted">{PACE_HELP[p]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="field wide">
        <label htmlFor="notes">
          Anything else? <span className="muted">(optional)</span>
        </label>
        <textarea
          id="notes"
          rows={2}
          maxLength={300}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Vegetarian, traveling with kids, avoid long walks, love jazz bars…"
        />
      </div>

      <div className="field wide form-actions">
        <button type="submit" className="button" disabled={busy}>
          {busy ? 'Planning…' : '✨ Plan my trip'}
        </button>
      </div>
    </form>
  );
}
