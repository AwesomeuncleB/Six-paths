import Link from 'next/link';
import { BedDouble, Bath, Maximize, MapPin, Users } from 'lucide-react';
import { categoryOf, compactMoney, flowOf, money } from '@/lib/catalog';
import type { Listing } from '@/lib/types';
import { Photo } from './photo';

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

export function ListingCard({ listing: l }: { listing: Listing }) {
  const c = categoryOf(l.category);
  const flow = flowOf(l);
  return (
    <Link href={`/properties/${l.id}`} className="card-lift group flex flex-col overflow-hidden rounded-2xl border border-border bg-card">
      <div className="relative aspect-[4/3] overflow-hidden bg-ink">
        <Photo src={l.image} category={l.category} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        <span className="absolute left-3 top-3 rounded-full bg-ink/85 px-3 py-1 text-[0.7rem] font-semibold tracking-wide text-gold-light backdrop-blur">{c.label}</span>
        {l.status !== 'Available' && <span className="absolute right-3 top-3"><StatusPill status={l.status} /></span>}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="line-clamp-2 font-semibold leading-snug">{l.title}</h3>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground"><MapPin className="size-3.5 shrink-0" />{l.area}, {l.city}</p>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          {l.beds > 0 && <span className="inline-flex items-center gap-1"><BedDouble className="size-4" />{l.beds} bed</span>}
          {l.baths > 0 && <span className="inline-flex items-center gap-1"><Bath className="size-4" />{l.baths} bath</span>}
          {l.size > 0 && <span className="inline-flex items-center gap-1"><Maximize className="size-3.5" />{l.size.toLocaleString()} m²</span>}
          {l.maxGuests > 0 && flow === 'shortlet' && <span className="inline-flex items-center gap-1"><Users className="size-4" />{l.maxGuests} guests</span>}
        </div>
        <div className="mt-auto flex items-end justify-between border-t border-border pt-3">
          <p className="tabular text-lg font-bold">{l.price >= 1e7 ? compactMoney(l.price) : money(l.price)}<span className="ml-1 text-sm font-normal text-muted-foreground">{c.unit}</span></p>
          <span className="text-xs font-medium text-gold-dark">{flow === 'sale' ? 'Plans available' : flow === 'rent' ? 'Flexible rent' : 'Book now'}</span>
        </div>
      </div>
    </Link>
  );
}
