'use client';

import { useState } from 'react';
import { formatMoney } from '@/lib/trip/request';
import type { BudgetBreakdown as Budget } from '@/lib/trip/trip';

type Segment = { key: keyof Budget; label: string; color: string };

// Fixed order: the same category always gets the same color.
const SEGMENTS: Segment[] = [
  { key: 'lodging', label: 'Lodging', color: 'var(--series-1)' },
  { key: 'food', label: 'Food', color: 'var(--series-2)' },
  { key: 'activities', label: 'Activities', color: 'var(--series-3)' },
  { key: 'transport', label: 'Transport', color: 'var(--series-4)' },
];

/** Stacked bar of estimated spend against the budget, with a value legend that doubles as the data table. */
export default function BudgetBreakdown({ budget, currency }: { budget: Budget; currency: string }) {
  const [active, setActive] = useState<Segment | null>(null);
  const scale = Math.max(budget.budget, budget.total) || 1;
  const over = budget.total > budget.budget;
  const money = (n: number) => formatMoney(n, currency);

  return (
    <section className="card budget" aria-labelledby="budget-heading">
      <div className="budget-head">
        <h2 id="budget-heading">Estimated budget</h2>
        <span className={over ? 'over' : 'under'}>
          {over ? `${money(-budget.remaining)} over` : `${money(budget.remaining)} left`}
        </span>
      </div>
      <p className="budget-total">
        <strong>{money(budget.total)}</strong> <span className="muted">of {money(budget.budget)}</span>
      </p>

      <div className="budget-bar" role="img" aria-label={`Estimated spend ${money(budget.total)} of ${money(budget.budget)} budget`}>
        {SEGMENTS.map((s) => {
          const value = budget[s.key];
          if (value <= 0) return null;
          return (
            <div
              key={s.key}
              className={`segment ${active && active.key !== s.key ? 'dim' : ''}`}
              style={{ width: `${(value / scale) * 100}%`, background: s.color }}
              onMouseEnter={() => setActive(s)}
              onMouseLeave={() => setActive(null)}
            />
          );
        })}
        {over && <div className="budget-marker" style={{ left: `${(budget.budget / scale) * 100}%` }} title="Your budget" />}
      </div>
      <p className="budget-hover muted" aria-hidden="true">
        {active
          ? `${active.label}: ${money(budget[active.key])} · ${Math.round((budget[active.key] / (budget.total || 1)) * 100)}% of spend`
          : 'Hover a segment for details'}
      </p>

      <table className="budget-legend">
        <caption className="sr-only">Budget breakdown</caption>
        <tbody>
          {SEGMENTS.map((s) => (
            <tr key={s.key} onMouseEnter={() => setActive(s)} onMouseLeave={() => setActive(null)}>
              <th scope="row">
                <span className="swatch" style={{ background: s.color }} aria-hidden="true" />
                {s.label}
                {s.key === 'lodging' && (
                  <span className="muted small"> · {budget.nights} {budget.nights === 1 ? 'night' : 'nights'}</span>
                )}
              </th>
              <td>{money(budget[s.key])}</td>
            </tr>
          ))}
          <tr className="per-person">
            <th scope="row">Per person</th>
            <td>{money(budget.perPerson)}</td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}
