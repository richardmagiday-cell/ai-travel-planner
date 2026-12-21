# AI Travel Planner

Enter a destination and a budget and get back a **day-by-day itinerary**: real places with times, costs and insider tips, pinned on a map, with a budget breakdown. Trips are saved in your browser so you can come back to them.

Built with **Next.js (App Router), TypeScript, the OpenAI API (Structured Outputs) and the Google Maps JavaScript API**.

> No API keys yet? Run the app anyway and open the **sample Lisbon itinerary** to see the full interface.

## Features

- **Trip planner form:** destination, optional start date, 1–7 days, total budget in 8 currencies, travelers, interests, pace (relaxed / balanced / packed) and free-text notes such as "vegetarian" or "traveling with kids"
- **Structured AI output:** the model must return JSON matching a strict schema, which the SDK parses into typed objects. No regex-scraping of chat text.
- **Day timelines:** each stop has a time, duration, category, cost, description and optional tip, plus a Google Maps link. Each day gets a one-click **route in Google Maps**.
- **Interactive map:** numbered pins per day, day tabs, and hover-linking between the timeline and its pin. The map auto-fits to the visible stops.
- **Budget breakdown:** lodging, food, activities and transport as a stacked bar against your budget, with per-person cost and an over-budget warning
- **Saved trips** in `localStorage` (no account needed), with delete, print-friendly styles and cross-tab sync
- **Graceful without keys:** without an OpenAI key the planner shows a setup notice and the sample trip still works. Without a Maps key, a placeholder replaces the map and every stop keeps its Google Maps link.

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Route Handlers) |
| Language | TypeScript (strict) |
| AI | OpenAI Chat Completions with Structured Outputs (`zodResponseFormat`) |
| Validation | Zod 4 for both the request body and the model's output schema |
| Maps | Google Maps JavaScript API via `@vis.gl/react-google-maps` (Advanced Markers) |
| Tests | Vitest |
| CI | GitHub Actions |

## Getting started

```bash
git clone https://github.com/richardmagiday-cell/ai-travel-planner.git
cd ai-travel-planner
npm install
cp .env.example .env.local   # then add your keys
npm run dev                  # http://localhost:3000
```

| Variable | Where it's used | Notes |
| --- | --- | --- |
| `OPENAI_API_KEY` | Server only | Required to generate itineraries |
| `OPENAI_MODEL` | Server only | Defaults to `gpt-5-mini`; any model with Structured Outputs works |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Browser | Maps JavaScript API key. **Restrict it to your domain** in Google Cloud Console |
| `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID` | Browser | Map ID for Advanced Markers (`DEMO_MAP_ID` works for development) |

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` / `npm start` | Production build / server |
| `npm test` | Unit tests |
| `npm run typecheck` | `tsc --noEmit` |

## How it works

```
TripForm ──POST /api/itinerary──▶ validate (zod) ──▶ rate limit ──▶ OpenAI (strict JSON schema)
                                                                         │
ItineraryView ◀── save to localStorage ◀── finalizeTrip() ◀──────────────┘
```

1. **Validate.** `lib/trip/request.ts` checks and normalizes the form input with Zod (string-to-number coercion, enums for currency, interests and pace, length limits).
2. **Prompt.** `lib/trip/prompt.ts` puts the rules in the system message and the traveler's request in the user message as a **JSON data block**. The system prompt says those fields are data, not instructions, which blunts prompt injection through the destination or notes fields.
3. **Generate.** `lib/trip/generate.ts` calls `chat.completions.parse` with `zodResponseFormat(itinerarySchema)`. The model can only return JSON matching the schema. Refusals, empty plans (non-existent destinations), auth errors and upstream rate limits become friendly HTTP errors.
4. **Don't trust, verify.** `finalizeTrip()` in `lib/trip/trip.ts` post-processes the draft:
   - trims to the requested number of days and attaches calendar dates
   - sorts stops by time, including unpadded times like `8:30`
   - **recomputes every total** instead of trusting the model's arithmetic; negative or `NaN` costs become 0
   - **drops implausible coordinates**: anything invalid, at (0, 0), or more than 150 km from the destination (haversine distance) is left off the map, with a warning
   - flags plans more than 10% over budget
5. **Protect the bill.** An in-memory sliding-window limiter allows 6 itineraries per IP every 10 minutes.

## Testing

```bash
npm test
```

The unit tests cover request validation, prompt construction (including that user notes stay inside the JSON block), that the Zod schema converts to a strict OpenAI JSON schema, post-processing (dates, sorting, budget math, coordinate filtering), the rate limiter, Google Maps link builders and saved-trip storage.

The full flow was also tested end to end against a local mock of the OpenAI API (`OPENAI_BASE_URL`): form → API → finalized trip → saved trip → delete, plus the error paths.

## Project structure

```
app/
  page.tsx                 Planner (form → loading → redirect to the saved trip)
  trips/page.tsx           Saved trips
  trips/[id]/page.tsx      Trip detail (sample-lisbon is built in)
  api/itinerary/route.ts   POST: validate, rate limit, generate, finalize
components/                TripForm, LoadingState, ItineraryView, DayCard, TripMap,
                           BudgetBreakdown, SavedTrips, TripDetail, SiteHeader
lib/
  trip/request.ts          Request schema, currencies, interests, money formatting
  trip/schema.ts           Model output schema (Structured Outputs)
  trip/prompt.ts           System and user messages
  trip/generate.ts         OpenAI call and error mapping
  trip/trip.ts             finalizeTrip(): dates, sorting, budget, coordinate checks
  trip/sample.ts           Hand-written sample itinerary
  geo.ts                   Haversine distance, coordinate checks, Google Maps links
  rateLimit.ts, storage.ts, config.ts
tests/                     Vitest unit tests
```

## Limitations and next steps

- Coordinates come from the model and are checked for plausibility, not geocoded. A next step is geocoding each stop with the Places API on the server.
- Prices and opening hours are estimates. The footer says so, and links go to Google Maps for current details.
- Possible additions: stream days as they generate, regenerate a single day, share a trip by link (which would need server storage), and export to calendar (.ics).

## License

[MIT](LICENSE)
