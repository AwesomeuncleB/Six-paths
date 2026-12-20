import { listingPath } from '@/lib/urls';
import Image from 'next/image';
import Link from 'next/link';
import { categoryOf, money } from '@/lib/catalog';
import { coverOf } from '@/lib/listing-photos';
import type { Category, Listing } from '@/lib/types';
import { NoPhoto } from './photo';
import { SaveButton } from './save-button';

export function StatusPill({ status }: { status: string }) {
  const tone = /Available|Active|Successful|Paid|Confirmed|Completed|Contacted/.test(status)
    ? 'bg-emerald-50 text-emerald-800 ring-emerald-200'
    : /Due|Pending|Reserved|Assigned|Reported|New|Upcoming|In progress|Accepted|maintenance|approval/.test(status)
      ? 'bg-amber-50 text-amber-800 ring-amber-200'
      : /Suspended|Declined|Failed|Cancelled|Urgent/.test(status)
        ? 'bg-red-50 text-red-700 ring-red-200'
        : 'bg-stone-100 text-stone-700 ring-stone-200';
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${tone}`}>{status}</span>;
}

export function priceLabel(l: Listing) {
  const c = categoryOf(l.category);
  return { amount: money(l.price), unit: c.unit };
}

const kind: Record<Category, string> = {
  'house-rent': 'For rent', 'house-sale': 'For sale', shortlet: 'Shortlet', hotel: 'Hotel room', shop: 'Shop', office: 'Office', land: 'Land',
};
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Photo first, text below, no box. The title link covers the whole card, and the Save button sits above it. `first` loads the photo at once, for the card at the top of a page. */
export function ListingCard({ listing: l, headingLevel: H = 'h3', first = false }: { listing: Listing; headingLevel?: 'h2' | 'h3'; first?: boolean }) {
  const photo = coverOf(l);
  const facts = [
    l.beds > 0 && l.category !== 'hotel' && plural(l.beds, 'bed'),
    l.baths > 0 && l.category !== 'hotel' && plural(l.baths, 'bath'),
    l.size > 0 && `${l.size.toLocaleString('en-NG')} m²`,
    l.maxGuests > 0 && plural(l.maxGuests, 'guest'),
  ].filter(Boolean).join(' · ');
  return (
    <article className="group relative min-w-0 text-text">
      <div className="relative aspect-[4/3] overflow-hidden rounded-photo bg-cream-2">
        {photo ? <Image src={photo.src} alt={photo.alt} fill loading={first ? 'eager' : 'lazy'} fetchPriority={first ? 'high' : 'auto'} sizes="(min-width: 1280px) 282px, (min-width: 1024px) 23vw, (min-width: 640px) 46vw, 90vw" className="object-cover transition-opacity group-hover:opacity-90" /> : <NoPhoto className="size-full" />}
        <span className="absolute left-3 top-3 rounded-chip bg-surface px-3 py-1 text-sm font-semibold">{l.status === 'Available' ? kind[l.category] : l.status}</span>
      </div>
      <SaveButton onPhoto id={l.id} title={l.title} className="absolute right-1 top-1 z-10" />
      <div className="pt-3 text-sm">
        <H className="truncate text-base font-semibold">
          <Link href={listingPath(l)} title={l.title} className="outline-none after:absolute after:inset-0 after:rounded-photo focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-gold-dark">{l.title}</Link>
        </H>
        <p className="truncate text-text-muted">{l.area === l.city ? l.city : `${l.area}, ${l.city}`}</p>
        <p className="truncate text-text-muted">{facts}</p>
        <p className="tabular mt-1 text-base"><span className="font-semibold">{money(l.price)}</span> <span className="text-text-muted">{categoryOf(l.category).unit}</span></p>
      </div>
    </article>
  );
}
