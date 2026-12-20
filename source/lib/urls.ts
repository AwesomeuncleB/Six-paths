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

/** Finds a listing from its address. The longest ID that matches wins, because IDs can contain hyphens. */
export function listingFromSlug<T extends Pick<Listing, 'id'>>(listings: T[], slug: string): T | undefined {
  return listings.filter(l => slug === l.id || slug.endsWith(`-${l.id}`)).sort((a, b) => b.id.length - a.id.length)[0];
}

/** A type and city page exists only with this many available listings. */
export const MIN_CITY_LISTINGS = 2;
export const hasCityPage = (listings: Listing[], category: Category, city: string) =>
  listings.filter(l => l.status === 'Available' && l.category === category && l.city === city).length >= MIN_CITY_LISTINGS;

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
