import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Bath, BedDouble, Check, ExternalLink, FileText, MapPin, Maximize, ShieldCheck, Users } from 'lucide-react';
import { Breadcrumb } from '@/components/site/breadcrumb';
import { JsonLd } from '@/components/site/json-ld';
import { BookingPanel } from '@/components/site/booking-panel';
import { Avatar } from '@/components/site/avatar';
import { forVisitors, isListed } from '@/lib/market';
import { photosOf } from '@/lib/listing-photos';
import { EnquiryForm } from '@/components/site/enquiry-form';
import { ListingCard, StatusPill } from '@/components/site/listing-card';
import { Gallery } from '@/components/site/gallery';
import { SaveButton } from '@/components/site/save-button';
import { Button } from '@/components/ui/button';
import { categoryOf, daysBetween, flowOf, money, shortDate } from '@/lib/catalog';
import { currentUser } from '@/lib/session';
import { listingData, listingText, seo, shareImage } from '@/lib/seo';
import { browsePath, listingPath } from '@/lib/urls';
import { find, read } from '@/lib/db';
import { listingAt, similarTo } from '@/lib/listings';
import { tick } from '@/lib/tick';
import { isVerified } from '@/lib/verification';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const listing = await listingAt(id);
  if (!listing || !isListed(listing)) return { title: 'Page not found', robots: { index: false, follow: true } };
  return seo({ ...listingText(listing), path: listingPath(listing), image: shareImage(listing), index: listing.status === 'Available' });
}

export default async function ListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await tick();
  const [me, found] = await Promise.all([currentUser(), listingAt(id)]);
  // Admins and the listing's own agent manage it from their dashboard, not the client page.
  if (found && me && (me.role === 'admin' || found.agentId === me.id)) redirect(`/dashboard?tab=listings&listing=${found.id}`);
  // A tenant or a buyer can still open their own place when it is off the site.
  const [own] = found && me && !isListed(found) ? await read(find('leases', { listing_id: found.id, tenant_id: me.id, status: 'Active' }), find('purchases', { listing_id: found.id, user_id: me.id })).then(x => x.flat()) : [];
  const listing = found && (isListed(found) || own) ? found : null;
  if (!listing) notFound();
  const mineOnly = { listing_id: listing.id, user_id: me?.id ?? '' };
  const [[agent], similar, [lease], [purchase], bills] = await read(
    find('users', { id: listing.agentId ?? '' }), similarTo(listing),
    find('leases', { listing_id: listing.id, tenant_id: me?.id ?? '', status: 'Active' }), find('purchases', mineOnly), find('bills', { ...mineOnly, status: 'Due' }, { order: ['due'], limit: 1 }),
  );
  const viewer = me ? { role: me.role, wallet: me.wallet, verified: isVerified(me) } : null;
  const nextBill = lease ? bills[0] : undefined;
  const mine = lease
    ? { kind: 'lease' as const, start: lease.start, end: lease.end, next: nextBill ? { label: nextBill.label, amount: nextBill.amount, due: nextBill.dueDate } : null }
    : purchase ? { kind: 'purchase' as const, status: purchase.status, paid: purchase.schedule.filter(x => x.status === 'Paid').reduce((t, x) => t + x.amount, 0), total: purchase.total }
      : null;
  const c = categoryOf(listing.category);
  const flow = flowOf(listing);
  const facts = [
    listing.beds > 0 && { icon: BedDouble, label: `${listing.beds} bedroom${listing.beds > 1 ? 's' : ''}` },
    listing.baths > 0 && { icon: Bath, label: `${listing.baths} bathroom${listing.baths > 1 ? 's' : ''}` },
    listing.size > 0 && { icon: Maximize, label: `${listing.size.toLocaleString()} m²${listing.category === 'land' ? ' plot' : ''}` },
    listing.maxGuests > 0 && { icon: Users, label: `Up to ${listing.maxGuests} guests` },
    listing.detail && { icon: FileText, label: listing.detail },
  ].filter(Boolean) as { icon: typeof Bath; label: string }[];

  const photos = photosOf(listing);
  const last = listing.priceLog?.[0];
  const changed = last && last.price !== listing.price && daysBetween(last.at, new Date().toISOString()) <= 90 ? last : null;
  const book = !mine && listing.status === 'Available';
  const h2 = 'text-xl font-semibold lg:text-2xl';

  return (
    <div className="bg-surface">
      <div className="page-width pb-(--section-space) pt-3">
        <Breadcrumb steps={[{ label: c.label, href: browsePath({ category: listing.category }) }]} current={listing.title} path={listingPath(listing)} />
        <JsonLd data={[listingData(listing, photos)]} />
        <div className="mt-1 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold lg:text-3xl">{listing.title}</h1>
            <p className="mt-2 flex items-start gap-2 text-text-muted"><MapPin aria-hidden className="mt-0.5 size-5 shrink-0" strokeWidth={1.5} />{listing.address}, {listing.city}</p>
          </div>
          <SaveButton id={listing.id} title={listing.title} className="shrink-0" />
        </div>
        <div className="mt-4"><Gallery images={photos} /></div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px] lg:gap-16">
          <div className="min-w-0 divide-y divide-line *:py-8 *:first:pt-0">
            <section aria-label="Facts">
              <div className="flex flex-wrap items-center gap-2"><span className="rounded-chip bg-cream-2 px-3 py-1 text-sm font-semibold">{c.label}</span><StatusPill status={listing.status} /></div>
              {changed && <p className="mt-3 text-sm text-text-muted">The price changed on {shortDate(changed.at)}. It was {money(changed.price)}.</p>}
              <ul className="mt-4 flex flex-wrap gap-x-8 gap-y-3">{facts.map(f => <li key={f.label} className="flex items-center gap-2"><f.icon aria-hidden className="size-5 text-text-muted" strokeWidth={1.5} />{f.label}</li>)}</ul>
            </section>
            <section aria-labelledby="about">
              <h2 id="about" className={h2}>About this listing</h2>
              <p className="mt-3 max-w-2xl">{listing.description}</p>
            </section>
            {listing.amenities.length > 0 && <section aria-labelledby="features">
              <h2 id="features" className={h2}>Features</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">{listing.amenities.map(a => <li key={a} className="flex items-center gap-3"><Check aria-hidden className="size-5 text-gold-dark" strokeWidth={1.5} />{a}</li>)}</ul>
            </section>}
            <section aria-labelledby="place">
              <h2 id="place" className={h2}>Location</h2>
              <p className="mt-3">{listing.address}, {listing.city}</p>
              <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${listing.address}, ${listing.city}, Nigeria`)}`} target="_blank" rel="noreferrer" className="focus-ring mt-1 inline-flex min-h-11 items-center gap-2 rounded-input text-gold-dark underline underline-offset-4 hover:text-text">Open in Google Maps<ExternalLink aria-hidden className="size-4" strokeWidth={1.5} /><span className="sr-only">(new tab)</span></a>
            </section>
            <section aria-label="Listed by" className="flex items-center gap-4">
              {agent ? <Avatar name={agent.name} photo={agent.photo} size={48} /> : <span className="grid size-12 shrink-0 place-items-center rounded-chip bg-gold text-ink"><ShieldCheck aria-hidden className="size-6" strokeWidth={1.5} /></span>}
              <div>
                <p className="font-semibold">Listed by {agent ? agent.name : 'Six Paths'}</p>
                <p className="text-sm text-text-muted">{agent ? 'Listing agent, verified by Six Paths' : 'Managed directly by Six Paths'}</p>
              </div>
            </section>
            {!mine && <section aria-labelledby="ask">
              <h2 id="ask" className={h2}>{flow === 'sale' ? 'Book an inspection or ask a question' : 'Ask a question'}</h2>
              <div className="mt-4"><EnquiryForm listingId={listing.id} sale={flow === 'sale'} defaults={me ? { name: me.name, email: me.email, phone: me.phone } : undefined} /></div>
            </section>}
          </div>
          <aside id="pay" aria-label="Price and payment" className="scroll-mt-20 lg:sticky lg:top-20 lg:self-start"><BookingPanel listing={forVisitors(listing)} viewer={viewer} mine={mine} /></aside>
        </div>

        {similar.length > 0 && (
          <section aria-labelledby="similar" className="border-t border-line pt-8">
            <h2 id="similar" className={h2}>Similar listings</h2>
            <div className="mt-4 grid gap-x-(--gutter) gap-y-8 sm:grid-cols-2 lg:grid-cols-4">{similar.map(l => <ListingCard key={l.id} listing={l} />)}</div>
          </section>
        )}
      </div>
      {book && (
        <div className="sticky bottom-0 z-30 border-t border-line bg-surface lg:hidden">
          <div className="page-width flex items-center justify-between gap-4 py-3">
            <p className="tabular min-w-0"><span className="text-xl font-semibold">{money(listing.price)}</span> <span className="text-sm text-text-muted">{c.unit}</span></p>
            <Button asChild><a href="#pay">{flow === 'rent' ? 'See rent plans' : flow === 'sale' ? 'See payment plans' : 'Choose dates'}</a></Button>
          </div>
        </div>
      )}
    </div>
  );
}
