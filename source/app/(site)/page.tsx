import Image from 'next/image';
import Link from 'next/link';
import { Check, ClipboardList, CreditCard, HardHat, House, Landmark, MessagesSquare, ReceiptText, Smartphone, Wallet, type LucideIcon } from 'lucide-react';
import { JsonLd } from '@/components/site/json-ld';
import { ListingCard } from '@/components/site/listing-card';
import { ListingRow } from '@/components/site/listing-row';
import { SearchBar } from '@/components/site/search-bar';
import { TypeRow } from '@/components/site/type-row';
import { Button } from '@/components/ui/button';
import { heroPhoto, ownerPhoto } from '@/lib/listing-photos';
import { getStore } from '@/lib/store';
import type { Category } from '@/lib/types';
import { organization, seo, website } from '@/lib/seo';
import { browsePath } from '@/lib/urls';
import { publicListings } from '@/lib/views';

export const dynamic = 'force-dynamic';
export const metadata = seo({
  title: 'Property to rent, buy or book in Nigeria',
  description: 'Rent or buy a house, book a shortlet or hotel room, or find a shop, office or land in Nigeria. See the full cost before you pay.',
  path: '/',
});

const services = [
  { icon: House, title: 'Real estate', text: 'Homes, shops, offices and land, checked by our team before they are listed.' },
  { icon: HardHat, title: 'Development', text: 'New builds and off-plan projects, delivered in stages you can follow.' },
  { icon: ClipboardList, title: 'Management', text: 'Rent collection, repairs and tenant care, handled from one dashboard.' },
  { icon: MessagesSquare, title: 'Consultation', text: 'Straight advice on buying, selling and investing in Nigerian property.' },
];

const payWays = [
  { title: 'Rentals', who: 'Houses, shops and offices', points: ['Pay yearly, 6-monthly or quarterly', 'No interest on split payments', 'Caution deposit refunded at move-out'] },
  { title: 'Shortlets', who: 'Furnished apartments', points: ['Pay per night for your dates', 'All fees shown upfront', 'Deposit refunded after checkout'] },
  { title: 'Sales', who: 'Houses and land', points: ['Outright payment', '6 or 12-month plans, no interest', 'Reserved from your first payment'] },
  { title: 'Hotels', who: 'Partner hotel rooms', points: ['Pay in full now', 'Or reserve with one night', 'Settle the balance at check-in'] },
];

const methods: [LucideIcon, string][] = [[CreditCard, 'Card'], [Landmark, 'Bank transfer'], [Smartphone, 'USSD'], [Wallet, 'Six Paths wallet'], [ReceiptText, 'Receipt for every payment']];

const partners = [
  { title: 'Agents', text: 'Agents earn commission on every deal they bring.', href: '/signup?role=agent', action: 'Become an agent' },
  { title: 'Repairers', text: 'Repairers get steady work on properties we manage.', href: '/signup?role=repairer', action: 'Join as a repairer' },
];

const h2 = 'text-2xl font-semibold lg:text-3xl';
const panel = 'rounded-photo border border-line bg-surface p-6';

const rows: { title: string; types: Category[] }[] = [
  { title: 'Places to stay', types: ['shortlet', 'hotel'] },
  { title: 'Homes to rent or buy', types: ['house-rent', 'house-sale'] },
  { title: 'Shops, offices and land', types: ['shop', 'office', 'land'] },
];

export default async function HomePage() {
  const available = publicListings(await getStore()).filter(l => l.status === 'Available');

  return (
    <div className="bg-surface">
      <JsonLd data={[organization, website]} />
      <section className="on-dark bg-ink pb-16 pt-8 text-white lg:pt-12">
        <div className="page-width grid items-center gap-8 lg:grid-cols-12 lg:gap-(--gutter)">
          <div className="lg:col-span-5">
            <h1 className="text-3xl font-semibold lg:text-4xl">
              <span className="sr-only">Find property to rent, buy or book in Nigeria.</span>
              <span aria-hidden>Find property to <span className="word-swap text-gold"><span>rent</span><span>buy</span><span>book</span></span><br /> in Nigeria.</span>
            </h1>
            <p className="mt-4 text-cream-2">Homes, stays and business space in one place.</p>
          </div>
          {/* On a phone the photo is hidden, and the 1px size makes the browser pick the smallest file. */}
          <Image src={heroPhoto.src} alt={heroPhoto.alt} width={1600} height={1200} loading="eager" fetchPriority="high" sizes="(min-width: 1280px) 690px, (min-width: 1024px) 57vw, 1px" className="hidden aspect-[2/1] w-full rounded-photo object-cover object-[50%_80%] lg:col-span-7 lg:block" />
        </div>
      </section>

      <div className="page-width">
        <div className="relative z-10 mx-auto -mt-8 max-w-4xl"><SearchBar /></div>
        <div className="mt-6"><TypeRow href={c => browsePath({ category: c ?? undefined })} count={c => available.filter(l => l.category === c).length} /></div>

        <div className="space-y-12 py-8">
          {rows.map(r => {
            const found = available.filter(l => r.types.includes(l.category)).sort((a, b) => Number(b.featured) - Number(a.featured));
            return found.length > 0 && <ListingRow key={r.title} title={r.title}>{found.map((l, i) => <li key={l.id}><ListingCard listing={l} first={r === rows[0] && i === 0} /></li>)}</ListingRow>;
          })}
          <div className="text-center"><Button asChild variant="outline" size="lg"><Link href="/properties">View all {available.length} listings</Link></Button></div>
        </div>
      </div>

      <section aria-labelledby="plans" className="bg-cream py-(--section-space)">
        <div className="page-width">
          <h2 id="plans" className={h2}>Payment plans</h2>
          <p className="mt-2">You see the full cost before you pay.</p>
          <ul className="mt-6 grid gap-(--gutter) sm:grid-cols-2 lg:grid-cols-4">
            {payWays.map(p => (
              <li key={p.title} className={panel}>
                <h3 className="text-xl font-semibold">{p.title}</h3>
                <p className="mt-1 text-sm text-text-muted">{p.who}</p>
                <ul className="mt-4 space-y-2">{p.points.map(x => <li key={x} className="flex gap-2"><Check aria-hidden className="mt-0.5 size-5 shrink-0 text-gold-dark" strokeWidth={1.5} />{x}</li>)}</ul>
              </li>
            ))}
          </ul>
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {methods.map(([Icon, label]) => <li key={label} className="flex items-center gap-2"><Icon aria-hidden className="size-5 text-text-muted" strokeWidth={1.5} />{label}</li>)}
          </ul>
        </div>
      </section>

      <section aria-labelledby="services" className="page-width py-(--section-space)">
        <h2 id="services" className={h2}>What we do</h2>
        <p className="mt-2 max-w-2xl">From the first viewing to the last instalment, one team looks after the property, the paperwork and the people.</p>
        <ul className="mt-6 grid gap-x-(--gutter) gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
          {services.map(s => (
            <li key={s.title}>
              <span className="flex size-12 items-center justify-center rounded-chip bg-cream-3 text-gold-dark"><s.icon aria-hidden className="size-6" strokeWidth={1.5} /></span>
              <h3 className="mt-4 text-xl font-semibold">{s.title}</h3>
              <p className="mt-2 text-text-muted">{s.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="partners" className="page-width pb-(--section-space)">
        <h2 id="partners" className={h2}>Work with us</h2>
        <div className="on-dark mt-6 grid overflow-hidden rounded-photo bg-ink text-white md:grid-cols-2">
          <div className="relative min-h-56 md:order-2"><Image src={ownerPhoto.src} alt={ownerPhoto.alt} fill sizes="(min-width: 1280px) 600px, (min-width: 768px) 50vw, 100vw" className="object-cover" /></div>
          <div className="flex flex-col items-start justify-center p-6 lg:p-12">
            <h3 className="text-2xl font-semibold">Property owners</h3>
            <p className="mt-2 mb-6 text-cream-2">List your home, shop, office or land. Our team checks it before it goes live.</p>
            <Button asChild><Link href="/signup?role=owner">List a property</Link></Button>
          </div>
        </div>
        <ul className="mt-(--gutter) grid gap-(--gutter) md:grid-cols-2">
          {partners.map(p => (
            <li key={p.title} className={`flex flex-col items-start ${panel}`}>
              <h3 className="text-xl font-semibold">{p.title}</h3>
              <p className="mt-2 mb-6">{p.text}</p>
              <Button asChild variant="outline" className="mt-auto"><Link href={p.href}>{p.action}</Link></Button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
