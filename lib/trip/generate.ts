import OpenAI from 'openai';
import { zodResponseFormat } from 'openai/helpers/zod';
import { buildMessages } from './prompt';
import type { TripRequest } from './request';
import { itinerarySchema, type ItineraryDraft } from './schema';

export const DEFAULT_MODEL = 'gpt-5-mini';

/** An error with an HTTP status and a message that is safe to show the user. */
export class PlannerError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

let client: OpenAI | undefined;

export function isConfigured(): boolean {
  return Boolean(process.env.OPENAI_API_KEY);
}

/**
 * Ask the model for an itinerary using Structured Outputs: the response is constrained to
 * itinerarySchema and parsed back into a typed object by the SDK.
 */
export async function generateItinerary(request: TripRequest): Promise<ItineraryDraft> {
  client ??= new OpenAI({ timeout: 90_000, maxRetries: 1 });

  try {
    const completion = await client.chat.completions.parse({
      model: process.env.OPENAI_MODEL || DEFAULT_MODEL,
      messages: buildMessages(request),
      response_format: zodResponseFormat(itinerarySchema, 'itinerary'),
    });

    const message = completion.choices[0]?.message;
    if (message?.refusal) throw new PlannerError(422, 'The planner declined this request. Try a different destination.');
    if (!message?.parsed) throw new PlannerError(502, 'The planner returned an empty response. Please try again.');
    if (message.parsed.days.length === 0) {
      throw new PlannerError(422, `Couldn’t find a destination called “${request.destination}”. Check the spelling?`);
    }
    return message.parsed;
  } catch (err) {
    if (err instanceof PlannerError) throw err;
    if (err instanceof OpenAI.APIError) {
      console.error('OpenAI API error:', err.status, err.message);
      if (err.status === 401 || err.status === 403) throw new PlannerError(500, 'The planner’s API key is invalid.');
      if (err.status === 429) throw new PlannerError(503, 'The planner is busy right now. Please try again in a minute.');
      throw new PlannerError(502, 'The planner service had a problem. Please try again.');
    }
    // e.g. LengthFinishReasonError when a very long trip runs out of output tokens
    console.error('Itinerary generation failed:', err);
    throw new PlannerError(502, 'Couldn’t generate an itinerary. Try fewer days or try again.');
  }
}
