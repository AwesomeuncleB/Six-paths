import Link from 'next/link';
import { X } from 'lucide-react';
import { Breadcrumb } from '@/components/site/breadcrumb';
import { Filters } from '@/components/site/filters';
import { ListingCard } from '@/components/site/listing-card';
import { SearchBar } from '@/components/site/search-bar';
import { TypeRow } from '@/components/site/type-row';
import { Button } from '@/components/ui/button';
import { categoryOf, money } from '@/lib/catalog';
import { browseText, seo } from '@/lib/seo';
import { getStore } from '@/lib/store';
import type { Category } from '@/lib/types';
import { browsePath, cityFromSlug, hasCityPage, type BrowseValues } from '@/lib/urls';
import { publicListings } from '@/lib/views';

const PAGE_SIZE = 12;
const keys = ['q', 'max', 'beds', 'sort', 'page'] as const;
export type Query = Record<string, string | string[] | undefined>;
type Place = { category: Category | null; city: string | null };

/** Keeps one clean value for each known key. */
function read(raw: Query, place: Place) {
  const one = (k: string) => { const v = raw[k]; return (Array.isArray(v) ? v[0] : v)?.trim() || undefined; };
  const sp: BrowseValues = { category: place.category ?? undefined, city: place.city ?? cityFromSlug(one('city') ?? '') ?? undefined };
  for (const k of keys) sp[k] = one(k);
  if (!(Number(sp.max) > 0)) delete sp.max;
  const hasBeds = !place.category || ['house-rent', 'house-sale', 'shortlet'].includes(place.category);
  if (!hasBeds || !(Number(sp.beds) > 0)) delete sp.beds;
  return { sp, hasBeds };
}

async function find(raw: Query, place: Place) {
  const { sp, hasBeds } = read(raw, place);
  const { category } = place;
  const available = publicListings(await getStore()).filter(l => l.status === 'Available');
  const q = (sp.q ?? '').toLowerCase();
  const list = available.filter(l =>
    (!category || l.category === category) &&
    (!sp.city || l.city === sp.city) &&
    (!sp.max || l.price <= Number(sp.max)) &&
    (!sp.beds || l.beds >= Number(sp.beds)) &&
    (!q || [l.title, l.area, l.city, l.address, l.description, ...l.amenities].join(' ').toLowerCase().includes(q)),
  ).sort((a, b) =>
    sp.sort === 'low' ? a.price - b.price
      : sp.sort === 'high' ? b.price - a.price
        : sp.sort === 'new' ? b.createdAt.localeCompare(a.createdAt)
          : Number(b.featured) - Number(a.featured));
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Math.floor(Number(sp.page)) || 1));
  return { sp, hasBeds, available, list, pages, page };
}

/** Search engines get the type pages and the type and city pages. Pages with filters or no listings stay out. */
export async function browseMetadata(raw: Query, place: Place) {
  const { sp, list, page } = await find(raw, place);
  const filtered = !!(sp.q || sp.max || sp.beds || sp.sort || (sp.city && !place.city));
  return seo({
    ...browseText(place.category, sp.city ?? null, page),
    path: browsePath({ category: sp.category, city: sp.city, page: page > 1 ? String(page) : undefined }),
    index: !filtered && list.length > 0,
  });
}

export async function Browse({ query, place }: { query: Query; place: Place }) {
  const { category } = place;
  const { sp, hasBeds, available, list, pages, page } = await find(query, place);
  const shown = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  /** This page's address with some values changed. Any change goes back to page 1. */
  const link = (change: BrowseValues) => {
    const next = { ...sp, page: undefined, ...change };
    return browsePath(next, !!next.category && !!next.city && hasCityPage(available, next.category as Category, next.city));
  };
  const label = category ? categoryOf(category).label : 'All listings';
  const heading = `${label}${sp.city ? ` in ${sp.city}` : ''}`;
  const chips = [
    sp.city && { label: sp.city, href: link({ city: undefined }) },
    sp.q && { label: `“${sp.q}”`, href: link({ q: undefined }) },
    sp.max && { label: `Up to ${money(Number(sp.max))}`, href: link({ max: undefined }) },
    sp.beds && { label: `${sp.beds}+ bedrooms`, href: link({ beds: undefined }) },
  ].filter(x => !!x);
  const clear = browsePath({ category: sp.category });

  return (
    <div className="bg-surface pb-(--section-space)">
      <div className="border-b border-line bg-cream py-6"><div className="page-width"><div className="mx-auto max-w-4xl"><SearchBar values={sp} keep={{ max: sp.max, beds: sp.beds, sort: sp.sort }} /></div></div></div>
      <div className="page-width">
        <div className="pt-3"><TypeRow active={category} href={c => link({ category: c ?? undefined })} count={c => available.filter(l => !c || l.category === c).length} /></div>
        {category && <div className="mt-3"><Breadcrumb steps={[{ label: 'All listings', href: '/properties' }, ...(sp.city ? [{ label, href: clear }] : [])]} current={sp.city ?? label} path={link({})} /></div>}
        <div className={`${category ? 'mt-1' : 'mt-6'} flex flex-wrap items-center justify-between gap-4`}>
          <div>
            <h1 className="text-2xl font-semibold lg:text-3xl">{heading}</h1>
            <p className="mt-1 text-text-muted" role="status">{list.length} {list.length === 1 ? 'listing' : 'listings'}{pages > 1 && `. Page ${page} of ${pages}.`}</p>
          </div>
          <Filters key={link({})} values={sp} keep={{ category: sp.category, city: sp.city, q: sp.q }} unit={category ? categoryOf(category).unit : ''} hasBeds={hasBeds} count={[sp.max, sp.beds, sp.sort].filter(Boolean).length} />
        </div>

        {chips.length > 0 && (
          <ul aria-label="Active filters" className="mt-4 flex flex-wrap items-center gap-2">
            {chips.map(c => <li key={c.label}><Link href={c.href} aria-label={`Remove filter: ${c.label}`} className="focus-ring flex min-h-11 items-center gap-2 rounded-chip border border-line-input px-4 text-sm transition-colors hover:border-text">{c.label}<X aria-hidden className="size-4" strokeWidth={1.5} /></Link></li>)}
            <li><Link href={clear} className="focus-ring flex min-h-11 items-center rounded-input px-3 text-sm underline underline-offset-4">Clear filters</Link></li>
          </ul>
        )}

        {shown.length ? (
          <div className="mt-6 grid gap-x-(--gutter) gap-y-8 sm:grid-cols-2 lg:grid-cols-4">{shown.map((l, i) => <ListingCard key={l.id} listing={l} first={i === 0} headingLevel="h2" />)}</div>
        ) : (
          <div className="mt-6 rounded-photo border border-line bg-cream p-8 text-center">
            <h2 className="text-xl font-semibold">{chips.length ? 'No listings match your search' : 'No listings here yet'}</h2>
            <p className="mt-2 mb-6">{chips.length ? 'Try another city or a higher price.' : 'Tell us what you need and we will help you look.'}</p>
            <Button asChild>{chips.length ? <Link href={clear}>Clear filters</Link> : <Link href="/contact">Contact us</Link>}</Button>
          </div>
        )}

        {pages > 1 && (
          <nav aria-label="Pages" className="mt-12 flex justify-center gap-1">
            {Array.from({ length: pages }, (_, i) => i + 1).map(n => <Link key={n} href={link({ page: n > 1 ? String(n) : undefined })} aria-label={`Page ${n}`} aria-current={n === page ? 'page' : undefined} className="focus-ring flex size-11 items-center justify-center rounded-chip transition-colors hover:bg-cream-2 aria-[current=page]:bg-ink aria-[current=page]:font-semibold aria-[current=page]:text-white">{n}</Link>)}
          </nav>
        )}
      </div>
    </div>
  );
}
