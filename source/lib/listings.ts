import { cache } from 'react';
import { find, howMany, read, readKept, tally, type Group } from './db';
import { isListed } from './market';
import type { Category, Listing } from './types';
import { idsInSlug, type BrowseValues, type Counts } from './urls';

/** What the public site shows: approved, not let or sold, and not from a suspended person. */
const open = { status: 'Available', hidden: 0 };
const asCounts = (g: Group[]): Counts => g.map(x => ({ category: x.by[0] as Category, city: String(x.by[1]), n: x.n }));
const countsQuery = tally('listings', open, ['category', 'city']);

export const countIn = (c: Counts, category?: Category | null) => c.reduce((t, x) => t + (!category || x.category === category ? x.n : 0), 0);
export const openCounts = async (): Promise<Counts> => asCounts(await readKept(countsQuery));

export const PAGE_SIZE = 12;
const orders: Record<string, string[]> = { low: ['price'], high: ['-price'], new: ['-created'] };

export async function browseListings(sp: BrowseValues, category: Category | null) {
  const where = {
    ...open, category: category ?? undefined, city: sp.city, words: sp.q ? { has: sp.q.toLowerCase() } : undefined,
    price: sp.max ? { lt: Number(sp.max) + 0.01 } : undefined, beds: sp.beds ? { gt: Number(sp.beds) - 0.01 } : undefined,
  };
  const wanted = Math.min(10_000, Math.max(1, Math.floor(Number(sp.page)) || 1));
  const page = (n: number) => find('listings', where, { order: orders[sp.sort ?? ''] ?? ['-featured', '-created'], limit: PAGE_SIZE, offset: (n - 1) * PAGE_SIZE });
  const [[rows, total], counts] = await Promise.all([read(page(wanted), tally('listings', where)), openCounts()]);
  const found = howMany(total), pages = Math.max(1, Math.ceil(found / PAGE_SIZE));
  // An address with a page number that is too high shows the last page.
  return { shown: wanted > pages ? (await read(page(pages)))[0] : rows, total: found, pages, page: Math.min(wanted, pages), counts };
}

/** The first listings of each group, for the rows on the home page. */
export async function homeListings(groups: Category[][]) {
  const rows = await read(...groups.map(types => find('listings', { ...open, category: types }, { order: ['-featured', '-created'], limit: 12 })));
  return rows as Listing[][];
}

const pick = (rows: Listing[]) => [...rows].sort((a, b) => b.id.length - a.id.length)[0] as Listing | undefined;
/** The listing at an address, in any state. */
export const listingAt = cache(async (slug: string) => pick((await read(find('listings', { id: idsInSlug(slug) })))[0]));

export const similarTo = (l: Listing) => find('listings', { ...open, category: l.category, id: { not: l.id } }, { order: ['-featured', '-created'], limit: 4 });

export async function savedListings(ids: string[]) {
  const [rows] = await read(find('listings', { id: ids.slice(0, 100) }));
  return ids.map(id => rows.find(l => l.id === id)).filter(l => !!l && isListed(l)) as Listing[];
}

/** Every open listing, for the sitemap. One sitemap can hold 50,000 addresses. */
export const allOpen = async () => (await read(find('listings', open, { order: ['-created'], limit: 45_000 })))[0];
