import Link from 'next/link';
import { Logo } from './logo';
import { categories } from '@/lib/catalog';

export function SiteFooter() {
  return (
    <footer className="grain relative overflow-hidden bg-ink text-white/70">
      <div className="gold-rule" />
      <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 md:grid-cols-[1.6fr_1fr_1fr]">
        <div>
          <Logo size="md" tagline />
          <p className="font-display mt-6 max-w-sm text-2xl leading-snug text-white">Every path to your next space.</p>
          <p className="mt-3 max-w-sm text-sm">Real estate, development, management and consultation. Find a home, a shop, an office or land, and pay your way.</p>
        </div>
        <div>
          <p className="eyebrow mb-3 text-gold">Explore</p>
          <ul className="space-y-2 text-sm">{categories.map(c => <li key={c.id}><Link className="hover:text-white" href={`/properties?category=${c.id}`}>{c.label}</Link></li>)}</ul>
        </div>
        <div>
          <p className="eyebrow mb-3 text-gold">Work with us</p>
          <ul className="space-y-2 text-sm">
            <li><Link className="hover:text-white" href="/signup?role=agent">List as an agent</Link></li>
            <li><Link className="hover:text-white" href="/signup?role=repairer">Join as a repairer</Link></li>
            <li><Link className="hover:text-white" href="/signin">Tenant sign in</Link></li>
          </ul>
        </div>
      </div>
      <div className="relative border-t border-white/10">
        <p className="mx-auto max-w-7xl px-4 py-5 text-xs text-white/45 sm:px-6">© {new Date().getFullYear()} Six Paths Assets Ltd. Payments on this site run in test mode.</p>
      </div>
    </footer>
  );
}
