import type { Metadata } from 'next';
import SiteHeader from '@/components/SiteHeader';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'AI Travel Planner', template: '%s · AI Travel Planner' },
  description: 'Turn a destination and a budget into a day-by-day itinerary with a map.',
  icons: { icon: '/favicon.svg' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SiteHeader />
        <main className="container main">{children}</main>
        <footer className="container site-footer no-print">
          Itineraries are AI-generated suggestions. Check opening hours and prices before you go.
        </footer>
      </body>
    </html>
  );
}
