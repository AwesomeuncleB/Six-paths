import Link from 'next/link';
import { ArrowRight, ArrowUpRight, CreditCard, Landmark, ShieldCheck, Smartphone, Wallet } from 'lucide-react';
import { ListingCard } from '@/components/site/listing-card';
import { SearchBar } from '@/components/site/search-bar';
import { categories, cities } from '@/lib/catalog';
import { photoPool, unsplash } from '@/lib/photos';
import { getStore } from '@/lib/store';
import { publicListings } from '@/lib/views';

export const dynamic = 'force-dynamic';

const HERO = 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=2400&q=75';
const CTA = 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=2000&q=70';

const pillars = [
  { n: '01', title: 'Real estate', text: 'Homes, shops, offices and land, checked by our team before they are listed.' },
  { n: '02', title: 'Development', text: 'New builds and off-plan projects, delivered in stages you can follow.' },
  { n: '03', title: 'Management', text: 'Rent collection, repairs and tenant care, handled from one dashboard.' },
  { n: '04', title: 'Consultation', text: 'Straight advice on buying, selling and investing in Nigerian property.' },
];

const payWays = [
  { title: 'Rentals', who: 'Houses · Shops · Offices', points: ['Pay yearly, 6-monthly or quarterly', 'No interest on split payments', 'Caution deposit refunded at move-out'] },
  { title: 'Shortlets', who: 'Furnished apartments', points: ['Pay per night for your dates', 'All fees shown upfront', 'Deposit refunded after checkout'] },
  { title: 'Sales', who: 'Houses · Land', points: ['Outright payment', '6 or 12-month plans, no interest', 'Reserved from your first payment'] },
  { title: 'Hotels', who: 'Partner hotel rooms', points: ['Pay in full now', 'Or reserve with one night', 'Settle the balance at check-in'] },
];

export default async function HomePage() {
  const listings = publicListings(await getStore());
  const available = listings.filter(l => l.status === 'Available');
  const counts = Object.fromEntries(categories.map(c => [c.id, available.filter(l => l.category === c.id).length]));
  const featured = available.filter(l => l.featured).slice(0, 6);

  return (
    <>
      {/* Hero */}
      <section className="grain relative -mt-16 flex min-h-[92vh] items-end overflow-hidden bg-ink text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={HERO} alt="" className="slow-zoom absolute inset-0 h-full w-full object-cover" />
        <div className="hero-shade absolute inset-0" />
        <div className="relative mx-auto w-full max-w-7xl px-4 pb-14 pt-36 sm:px-6 md:pb-20">
          <p className="eyebrow eyebrow-line fade-up text-gold-light">Six Paths Assets Ltd</p>
          <h1 className="font-display fade-up d1 mt-6 max-w-3xl text-5xl leading-[1.02] font-medium sm:text-6xl lg:text-7xl">
            Find the space that <em className="gold-shimmer not-italic sm:italic">defines</em> you.
          </h1>
          <p className="fade-up d2 mt-6 max-w-xl text-lg leading-relaxed text-white/75">
            Homes to rent or own, shortlets, hotel rooms, shops, offices and land, with payment plans made for each.
          </p>
          <div className="fade-up d3 mt-10 max-w-4xl"><SearchBar /></div>
          <dl className="fade-up d4 mt-12 grid max-w-3xl grid-cols-2 gap-6 border-t border-white/15 pt-8 sm:grid-cols-4">
            {[[`${available.length}`, 'Spaces available'], [`${cities.length}`, 'Cities'], [`${categories.length}`, 'Ways to live & work'], ['0%', 'Interest on plans']].map(([v, l]) => (
              <div key={l} className="flex flex-col-reverse"><dt className="mt-1 text-xs uppercase tracking-[0.18em] text-white/55">{l}</dt><dd className="font-display text-3xl text-gold-light">{v}</dd></div>
            ))}
          </dl>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow eyebrow-line text-gold-dark">Collections</p>
            <h2 className="font-display mt-4 text-4xl font-medium sm:text-5xl">Choose your path</h2>
          </div>
          <Link href="/properties" className="group inline-flex items-center gap-2 text-sm font-medium">View all spaces <ArrowRight className="size-4 text-gold-dark transition-transform group-hover:translate-x-1" /></Link>
        </div>
        <div className="mt-12 grid auto-rows-[220px] gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((c, i) => (
            <Link key={c.id} href={`/properties?category=${c.id}`}
              className={`lux-card group relative overflow-hidden rounded-2xl bg-ink ${i === 0 ? 'lg:col-span-2 lg:row-span-2' : i === 1 || i === categories.length - 1 ? 'lg:col-span-2' : ''}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={unsplash(photoPool[c.id][0]).replace('w=1200', i === 0 ? 'w=1400' : 'w=800')} alt="" className="absolute inset-0 h-full w-full object-cover opacity-90" loading="lazy" />
              <div className="img-shade absolute inset-0" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6 text-white">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-gold-light">{counts[c.id]} available</p>
                  <h3 className={`font-display mt-1 font-medium ${i === 0 ? 'text-4xl' : 'text-2xl'}`}>{c.label}</h3>
                  {i === 0 && <p className="mt-2 max-w-sm text-sm text-white/70">{c.blurb}</p>}
                </div>
                <span className="grid size-10 shrink-0 place-items-center rounded-full border border-white/30 transition-colors group-hover:border-gold group-hover:bg-gold group-hover:text-ink"><ArrowUpRight className="size-4" /></span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured */}
      <section className="bg-[#f1ece0]/60 py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="eyebrow eyebrow-line text-gold-dark">Featured</p>
              <h2 className="font-display mt-4 text-4xl font-medium sm:text-5xl">Hand-picked by Six Paths</h2>
            </div>
            <Link href="/properties" className="group inline-flex items-center gap-2 text-sm font-medium">Browse everything <ArrowRight className="size-4 text-gold-dark transition-transform group-hover:translate-x-1" /></Link>
          </div>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{featured.map(l => <ListingCard key={l.id} listing={l} />)}</div>
        </div>
      </section>

      {/* Pillars */}
      <section className="grain relative overflow-hidden bg-ink py-24 text-white">
        <div className="pointer-events-none absolute -right-40 top-1/2 size-[520px] -translate-y-1/2 rounded-full bg-gold/10 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl gap-14 px-4 sm:px-6 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <p className="eyebrow eyebrow-line text-gold">What we do</p>
            <h2 className="font-display mt-4 text-4xl font-medium leading-tight sm:text-5xl">Six paths. <span className="gold-text">One standard.</span></h2>
            <p className="mt-6 max-w-md text-white/65">From the first viewing to the last instalment, one team looks after the property, the paperwork and the people.</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-mark.png" alt="" className="mt-10 w-24 opacity-90 drop-shadow-[0_10px_30px_rgba(212,166,62,0.35)]" />
          </div>
          <div className="grid gap-px overflow-hidden rounded-2xl bg-white/10 sm:grid-cols-2">
            {pillars.map(p => (
              <div key={p.n} className="bg-ink p-8 transition-colors hover:bg-[#15120d]">
                <p className="font-display text-5xl gold-text">{p.n}</p>
                <h3 className="mt-6 text-xl font-semibold tracking-wide">{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/60">{p.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Payments */}
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow text-gold-dark">Pay your way</p>
          <h2 className="font-display mt-4 text-4xl font-medium sm:text-5xl">Payment plans built for each space</h2>
          <p className="mt-4 text-muted-foreground">Every plan is interest-free. You see the full cost before you pay.</p>
        </div>
        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {payWays.map(p => (
            <div key={p.title} className="gold-frame rounded-2xl bg-card p-7 shadow-[0_20px_50px_-35px_rgba(12,11,9,0.4)]">
              <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{p.who}</p>
              <h3 className="font-display mt-3 text-2xl font-medium">{p.title}</h3>
              <div className="gold-rule my-5" />
              <ul className="space-y-3 text-sm">{p.points.map(x => <li key={x} className="flex gap-3"><span className="mt-[7px] size-1.5 shrink-0 rotate-45 bg-gold" />{x}</li>)}</ul>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-muted-foreground">
          {[[CreditCard, 'Card'], [Landmark, 'Bank transfer'], [Smartphone, 'USSD'], [Wallet, 'Six Paths wallet'], [ShieldCheck, 'Receipt for every payment']].map(([Icon, label]) => {
            const I = Icon as typeof Wallet;
            return <span key={label as string} className="inline-flex items-center gap-2"><I className="size-4 text-gold-dark" />{label as string}</span>;
          })}
        </div>
      </section>

      {/* Partner CTA */}
      <section className="px-4 pb-24 sm:px-6">
        <div className="grain relative mx-auto max-w-7xl overflow-hidden rounded-3xl bg-ink text-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={CTA} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" loading="lazy" />
          <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/85 to-ink/30" />
          <div className="relative grid gap-10 p-8 sm:p-14 md:grid-cols-2">
            <div>
              <p className="eyebrow eyebrow-line text-gold-light">Partner with us</p>
              <h2 className="font-display mt-4 text-4xl font-medium leading-tight sm:text-5xl">Grow with Six Paths</h2>
              <p className="mt-4 max-w-md text-white/70">Agents earn commission on every deal they bring. Repairers get steady work on properties we manage.</p>
            </div>
            <div className="flex flex-col justify-end gap-3 sm:flex-row md:justify-end md:self-end">
              <Link href="/signup?role=agent" className="btn-gold inline-flex h-12 items-center justify-center gap-2 rounded-full px-7 text-sm">Become an agent <ArrowRight className="size-4" /></Link>
              <Link href="/signup?role=repairer" className="btn-ghost-gold inline-flex h-12 items-center justify-center rounded-full px-7 text-sm font-medium">Join as a repairer</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
