'use client';

import { useEffect, useState } from 'react';

const STEPS = [
  'Scouting neighborhoods…',
  'Finding places locals love…',
  'Checking what fits your budget…',
  'Grouping stops to cut travel time…',
  'Booking a table for dinner (in spirit)…',
  'Putting the finishing touches on your days…',
];

/** Generation takes 20–60 seconds, so show progress messages instead of a bare spinner. */
export default function LoadingState({ destination }: { destination: string }) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 5000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="card loading" role="status" aria-live="polite">
      <div className="globe" aria-hidden="true">🌍</div>
      <h2>Planning your trip to {destination}</h2>
      <p className="muted">{STEPS[step]}</p>
      <div className="progress" aria-hidden="true">
        <div style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
      </div>
    </div>
  );
}
