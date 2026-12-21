import { z } from 'zod';

export const INTERESTS = [
  'food',
  'history',
  'art',
  'nature',
  'nightlife',
  'shopping',
  'adventure',
  'relaxation',
  'architecture',
  'local culture',
] as const;

export const PACES = ['relaxed', 'balanced', 'packed'] as const;
export const CURRENCIES = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY', 'MXN', 'INR'] as const;
export const MAX_DAYS = 7;

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
  .refine((d) => !Number.isNaN(Date.parse(`${d}T00:00:00Z`)), 'Invalid date');

/** What the planner form sends. Everything is validated on the server before it reaches the prompt. */
export const tripRequestSchema = z.object({
  destination: z.string().trim().min(2, 'Enter a destination').max(80),
  startDate: isoDate.nullable().default(null),
  days: z.coerce.number().int().min(1).max(MAX_DAYS, `Plan up to ${MAX_DAYS} days at a time`),
  budget: z.coerce.number().positive('Budget must be more than 0').max(1_000_000),
  currency: z.enum(CURRENCIES).default('USD'),
  travelers: z.coerce.number().int().min(1).max(12).default(1),
  interests: z.array(z.enum(INTERESTS)).max(INTERESTS.length).default([]),
  pace: z.enum(PACES).default('balanced'),
  notes: z.string().trim().max(300).default(''),
});

export type TripRequest = z.infer<typeof tripRequestSchema>;

/** Validate a request body, returning either the clean request or a readable error. */
export function parseTripRequest(body: unknown): { ok: true; data: TripRequest } | { ok: false; error: string } {
  const result = tripRequestSchema.safeParse(body);
  if (result.success) return { ok: true, data: result.data };
  const issue = result.error.issues[0];
  const field = issue.path.join('.');
  return { ok: false, error: field ? `${field}: ${issue.message}` : issue.message };
}

export function formatMoney(amount: number, currency: string): string {
  // Whole amounts (and large or yen amounts) without cents; otherwise always two decimals.
  const cents = currency !== 'JPY' && amount < 1000 && !Number.isInteger(amount);
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: cents ? 2 : 0,
    minimumFractionDigits: cents ? 2 : 0,
  }).format(amount);
}
