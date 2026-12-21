import type { Metadata } from 'next';
import SavedTrips from '@/components/SavedTrips';

export const metadata: Metadata = { title: 'Saved trips' };

export default function TripsPage() {
  return (
    <section>
      <h1 className="page-title">Saved trips</h1>
      <SavedTrips />
    </section>
  );
}
