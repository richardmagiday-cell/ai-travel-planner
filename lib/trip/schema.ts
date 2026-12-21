import { z } from 'zod';

// The shape the model must return. It is sent to OpenAI as a strict JSON schema (Structured Outputs),
// so every field is required and optional values are expressed as nullable.

export const CATEGORIES = [
  'sightseeing',
  'food',
  'culture',
  'nature',
  'nightlife',
  'shopping',
  'adventure',
  'relaxation',
  'transport',
] as const;

const place = z.object({
  name: z.string().describe('Name of the place, e.g. "Belém Tower"'),
  address: z.string().describe('Street address or neighborhood'),
  lat: z.number().describe('Latitude in decimal degrees'),
  lng: z.number().describe('Longitude in decimal degrees'),
});

export const activitySchema = z.object({
  time: z.string().describe('Start time in 24h HH:MM'),
  name: z.string(),
  description: z.string().describe('One or two sentences on what to do and why it is worth it'),
  category: z.enum(CATEGORIES),
  durationMinutes: z.number().int(),
  estimatedCost: z.number().describe('Total cost for the whole group in the trip currency; 0 if free'),
  location: place,
  tip: z.string().nullable().describe('An insider tip, or null'),
});

export const daySchema = z.object({
  title: z.string().describe('Short theme for the day, e.g. "Old town and river views"'),
  neighborhood: z.string().describe('Main area of the city covered this day'),
  activities: z.array(activitySchema),
});

export const itinerarySchema = z.object({
  tripTitle: z.string(),
  summary: z.string().describe('Two or three sentences describing the trip'),
  destination: z.object({
    name: z.string(),
    country: z.string(),
    lat: z.number(),
    lng: z.number(),
  }),
  lodging: z.object({
    suggestion: z.string().describe('Type of accommodation that fits the budget'),
    area: z.string().describe('Recommended neighborhood to stay in'),
    nightlyCost: z.number().describe('Total per night for the whole group in the trip currency'),
  }),
  dailyTransportCost: z.number().describe('Local transport per day for the whole group'),
  days: z.array(daySchema),
  localTips: z.array(z.string()).describe('3-5 practical tips: etiquette, transit passes, scams to avoid'),
  packingList: z.array(z.string()).describe('Up to 8 items specific to this destination and season'),
});

export type Activity = z.infer<typeof activitySchema>;
export type ItineraryDraft = z.infer<typeof itinerarySchema>;
