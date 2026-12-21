'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  { href: '/', label: 'Plan a trip' },
  { href: '/trips', label: 'Saved trips' },
];

export default function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="site-header no-print">
      <div className="container header-inner">
        <Link href="/" className="logo">
          <span aria-hidden="true">🧭</span> AI Travel Planner
        </Link>
        <nav aria-label="Main">
          {LINKS.map((link) => {
            const active = link.href === '/' ? pathname === '/' : pathname.startsWith(link.href);
            return (
              <Link key={link.href} href={link.href} aria-current={active ? 'page' : undefined}>
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
