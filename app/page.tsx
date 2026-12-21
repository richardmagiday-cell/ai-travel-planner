import { connection } from 'next/server';
import Planner from '@/components/Planner';
import { isConfigured } from '@/lib/trip/generate';

export default async function HomePage() {
  // Read the API key at request time (not build time) so deploys can add it later.
  await connection();
  return <Planner plannerReady={isConfigured()} />;
}
