import { NextResponse } from 'next/server';
import { clientIp, createRateLimiter } from '@/lib/rateLimit';
import { generateItinerary, isConfigured, PlannerError } from '@/lib/trip/generate';
import { parseTripRequest } from '@/lib/trip/request';
import { finalizeTrip } from '@/lib/trip/trip';

// Generation can take 20-60 seconds for longer trips.
export const maxDuration = 90;

// Each itinerary is a paid API call, so cap how often one client can generate.
const limiter = createRateLimiter({ limit: 6, windowMs: 10 * 60 * 1000 });

function error(status: number, message: string, headers?: HeadersInit) {
  return NextResponse.json({ error: message }, { status, headers });
}

export async function POST(request: Request) {
  if (!isConfigured()) {
    return error(503, 'The AI planner isn’t set up on this server (OPENAI_API_KEY is missing). Try the sample trip instead.');
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return error(400, 'Request body must be JSON.');
  }

  const parsed = parseTripRequest(body);
  if (!parsed.ok) return error(400, parsed.error);

  const limit = limiter(clientIp(request.headers));
  if (!limit.ok) {
    return error(429, `You’ve planned a lot of trips! Try again in ${Math.ceil(limit.retryAfterSeconds / 60)} min.`, {
      'Retry-After': String(limit.retryAfterSeconds),
    });
  }

  try {
    const draft = await generateItinerary(parsed.data);
    const trip = finalizeTrip(draft, parsed.data, { id: crypto.randomUUID(), createdAt: new Date().toISOString() });
    return NextResponse.json({ trip });
  } catch (err) {
    if (err instanceof PlannerError) return error(err.status, err.message);
    console.error(err);
    return error(500, 'Something went wrong while planning your trip.');
  }
}
