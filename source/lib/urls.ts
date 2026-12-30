import { cities } from './catalog';
import type { Category, Listing } from './types';

/** The first part of the address for each type. */
export const typeSlugs: Record<Category, string> = {
  'house-rent': 'rent', 'house-sale': 'buy', shortlet: 'shortlets', hotel: 'hotels', shop: 'shops', office: 'offices', land: 'land',
};
export const typeFromSlug = (slug: string) => (Object.keys(typeSlugs) as Category[]).find(c => typeSlugs[c] === slug) ?? null;
export const cityFromSlug = (slug: string) => cities.find(c => c.toLowerCase() === slug.toLowerCase()) ?? null;

const slugify = (s: string) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/(\d),(?=\d)/g, '$1').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** /properties/3-bedroom-bungalow-barnawa-kaduna-l-rent-1. Only the ID at the end finds the listing. */
export const listingPath = (l: Pick<Listing, 'id' | 'title' | 'city'>) => `/properties/${slugify(`${l.title} ${l.city}`)}-${l.id}`;

/** Every ID that an address could end with, longest first, because IDs can contain hyphens. */
export const idsInSlug = (slug: string) => { const p = slug.split('-'); return p.map((_, i) => p.slice(i).join('-')).slice(0, 80); };

/** How many available listings there are for each type and city. */
export type Counts = { category: Category; city: string; n: number }[];
/** A type and city page exists only with this many available listings. */
export const MIN_CITY_LISTINGS = 2;
export const hasCityPage = (counts: Counts, category: Category, city: string) => (counts.find(c => c.category === category && c.city === city)?.n ?? 0) >= MIN_CITY_LISTINGS;

export type BrowseValues = Partial<Record<'category' | 'city' | 'q' | 'max' | 'beds' | 'sort' | 'page', string>>;

/**
 * The address for a search. Pass cityPage = false when the type and city page does not exist.
 * Code in the browser cannot know, so it leaves the default and proxy.ts corrects the address.
 */
export function browsePath({ category, city, ...filters }: BrowseValues, cityPage = true) {
  const type = category && typeSlugs[category as Category];
  const inPath = !!(type && city && cityPage);
  const p = new URLSearchParams();
  if (city && !inPath) p.set('city', city);
  for (const [k, v] of Object.entries(filters)) if (v) p.set(k, v);
  return `${type ? `/${type}${inPath ? `/${city.toLowerCase()}` : ''}` : '/properties'}${p.size ? `?${p}` : ''}`;
}
