import Link from 'next/link';
import { ArrowRight, BedDouble, Building2, CalendarDays, CreditCard, Hammer, Home, Hotel, KeyRound, LandPlot, Store, Wallet } from 'lucide-react';
import { ListingCard } from '@/components/site/listing-card';
import { SearchBar } from '@/components/site/search-bar';
import { categories } from '@/lib/catalog';
import { getStore } from '@/lib/store';
import { publicListings } from '@/lib/views';
import type { Category } from '@/lib/types';

export const dynamic = 'force-dynamic';

const icons: Record<Category, typeof Home> = { 'house-rent': KeyRound, 'house-sale': Home, shortlet: BedDouble, hotel: Hotel, shop: Store, office: Building2, land: LandPlot };

const payWays = [
  { title: 'Rentals', icon: KeyRound, who: 'Houses, shops and offices', points: ['Pay yearly, every 6 months or every 3 months', 'No interest on split payments', 'Caution deposit refunded at move-out'] },
  { title: 'Shortlets', icon: CalendarDays, who: 'Furnished apartments', points: ['Pay per night for the dates you pick', 'Cleaning fee shown upfront', 'Caution deposit refunded after checkout'] },
  { title: 'Sales', icon: Home, who: 'Houses and land', points: ['Outright payment', '6 or 12-month plans with no interest', 'Property reserved from your first payment'] },
  { title: 'Hotels', icon: Hotel, who: 'Partner hotel rooms', points: ['Pay in full now', 'Or pay one night to reserve', 'Settle the balance at check-in'] },
];

export default async function HomePage() {
  const listings = publicListings(await getStore());
  const counts = Object.fromEntries(categories.map(c => [c.id, listings.filter(l => l.category === c.id && l.status === 'Available').length]));
  const featured = listings.filter(l => l.featured && l.status === 'Available').slice(0, 8);

  return (
    <>
      <section className="hero-grid relative overflow-hidden bg-ink text-white">
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-[radial-gradient(60%_80%_at_50%_100%,rgba(212,166,62,0.22),transparent)]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pb-16 pt-14 sm:px-6 md:grid-cols-[1.25fr_1fr] md:pb-24 md:pt-20">
          <div>
            <p className="eyebrow text-gold">Real estate · Development · Management · Consultation</p>
            <h1 className="font-display mt-4 text-4xl leading-[1.08] font-medium sm:text-5xl lg:text-6xl">
              Every path to your next <span className="gold-text">space</span> starts here.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-white/70">Rent a home, book a shortlet or hotel room, lease a shop or office, or buy a house or land, with payment options made for each.</p>
            <div className="mt-8"><SearchBar /></div>
          </div>
          <div className="relative mx-auto hidden w-full max-w-sm md:block">
            <div className="absolute inset-8 rounded-full bg-gold/20 blur-3xl" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-mark.png" alt="" className="relative mx-auto w-64 drop-shadow-[0_10px_40px_rgba(212,166,62,0.35)] lg:w-72" />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow text-gold-dark">Browse by type</p>
            <h2 className="font-display mt-2 text-3xl font-medium">What are you looking for?</h2>
          </div>
          <Link href="/properties" className="hidden items-center gap-1 text-sm font-medium text-gold-dark hover:underline sm:inline-flex">See everything <ArrowRight className="size-4" /></Link>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
          {categories.map(c => {
            const Icon = icons[c.id];
            return (
              <Link key={c.id} href={`/properties?category=${c.id}`} className="card-lift group flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
                <span className="grid size-11 place-items-center rounded-xl bg-ink text-gold-light transition-colors group-hover:bg-gold group-hover:text-ink"><Icon className="size-5" /></span>
                <span>
                  <span className="block font-semibold leading-tight">{c.label}</span>
                  <span className="mt-1 block text-sm text-muted-foreground">{counts[c.id]} available</span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow text-gold-dark">Featured</p>
            <h2 className="font-display mt-2 text-3xl font-medium">Hand-picked by Six Paths</h2>
          </div>
          <Link href="/properties" className="inline-flex items-center gap-1 text-sm font-medium text-gold-dark hover:underline">View all <ArrowRight className="size-4" /></Link>
        </div>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{featured.map(l => <ListingCard key={l.id} listing={l} />)}</div>
      </section>

      <section className="bg-ink py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="eyebrow text-gold">Pay your way</p>
          <h2 className="font-display mt-2 max-w-2xl text-3xl font-medium">Payment options built for how each space is used</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {payWays.map(p => (
              <div key={p.title} className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
                <p.icon className="size-6 text-gold" />
                <h3 className="mt-4 text-lg font-semibold">{p.title}</h3>
                <p className="text-sm text-white/55">{p.who}</p>
                <ul className="mt-4 space-y-2 text-sm text-white/80">{p.points.map(x => <li key={x} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-gold" />{x}</li>)}</ul>
              </div>
            ))}
          </div>
          <p className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-white/60"><span className="inline-flex items-center gap-2"><CreditCard className="size-4 text-gold" />Card</span><span>Bank transfer</span><span>USSD</span><span className="inline-flex items-center gap-2"><Wallet className="size-4 text-gold" />Six Paths wallet</span></p>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-5 px-4 py-16 sm:px-6 md:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-8">
          <Building2 className="size-7 text-gold-dark" />
          <h3 className="font-display mt-4 text-2xl font-medium">Agents and realtors</h3>
          <p className="mt-2 text-muted-foreground">List properties under your name, track enquiries, and see the commission you have earned and what is due.</p>
          <Link href="/signup?role=agent" className="btn-gold mt-6 inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm">Become an agent <ArrowRight className="size-4" /></Link>
        </div>
        <div className="rounded-2xl border border-border bg-card p-8">
          <Hammer className="size-7 text-gold-dark" />
          <h3 className="font-display mt-4 text-2xl font-medium">Repairers</h3>
          <p className="mt-2 text-muted-foreground">Plumbers, electricians, painters and carpenters: get repair jobs on Six Paths properties and get paid when the work is confirmed.</p>
          <Link href="/signup?role=repairer" className="mt-6 inline-flex h-10 items-center gap-2 rounded-full border border-ink px-5 text-sm font-medium hover:bg-ink hover:text-white">Join as a repairer <ArrowRight className="size-4" /></Link>
        </div>
      </section>
    </>
  );
}
