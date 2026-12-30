import type { Metadata } from 'next';
import { categoryOf, money } from './catalog';
import { company } from './company';
import { coverOf } from './listing-photos';
import type { Category, Listing, Store } from './types';
import { listingPath } from './urls';

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://six-paths.vercel.app').replace(/\/$/, '');
export const absolute = (path: string) => `${siteUrl}${path === '/' ? '' : path}`;

type ShareImage = { url: string; width?: number; height?: number; alt: string };

const SUFFIX = ' | Six Paths';
const defaultImage = { url: '/og.png', width: 1200, height: 630, alt: 'Six Paths. Real estate, development, management and consultation in Nigeria.' };

/** Title, description, main address and share image for one page. */
export function seo({ title, description, path, image = defaultImage, index = true }: { title: string; description: string; path: string; image?: ShareImage; index?: boolean }): Metadata {
  const full = title + SUFFIX;
  return {
    title: { absolute: full },
    description,
    ...(index ? { alternates: { canonical: path } } : { robots: { index: false, follow: true } }),
    openGraph: { type: 'website', siteName: company.name, locale: 'en_NG', title: full, description, url: path, images: [image] },
    twitter: { card: 'summary_large_image', title: full, description, images: [image] },
  };
}

/** Search text for each type. `in` is a city, or Nigeria. Titles with the site name are 50 to 60 characters. Descriptions are 120 to 155. */
const typeText: Record<Category, { title: (place: string) => string; description: (place: string) => string }> = {
  'house-rent': { title: p => `Houses and flats for rent in ${p}: full costs`, description: p => `See houses and flats for rent in ${p}. Each listing shows the rent, service charge and caution deposit. Pay yearly, 6-monthly or quarterly.` },
  'house-sale': { title: p => `Houses for sale in ${p}: prices and plans`, description: p => `See houses for sale in ${p} with photos and full prices. Pay once, or use a 6 or 12-month plan with no interest. Ask for an inspection.` },
  shortlet: { title: p => `Shortlets in ${p}: apartments by the night`, description: p => `Book a furnished shortlet apartment in ${p}. See the price per night, the cleaning fee and the caution deposit before you pay for your dates.` },
  hotel: { title: p => `Hotel rooms in ${p}: prices and booking`, description: p => `Compare hotel rooms in ${p} with photos and prices per night. Pay in full, or pay for one night now and the balance at check-in.` },
  shop: { title: p => `Shop spaces for rent in ${p}: yearly prices`, description: p => `See shop spaces for rent in ${p}. Each listing shows the size, the yearly rent and the other costs. Pay yearly, 6-monthly or quarterly.` },
  office: { title: p => `Office spaces for rent in ${p}: yearly prices`, description: p => `See office spaces for rent in ${p}. Each listing shows the size, the yearly rent and the other costs. Pay yearly, 6-monthly or quarterly.` },
  land: { title: p => `Land for sale in ${p}: plots and prices`, description: p => `See plots of land for sale in ${p} with the size, the title document and the full price. Pay once, or use a 6 or 12-month plan with no interest.` },
};

export function browseText(category: Category | null, city: string | null, page: number) {
  const place = city ?? 'Nigeria';
  const t = category ? typeText[category] : null;
  const title = t ? t.title(place) : page > 1 ? 'All property listings in Nigeria' : 'All property listings to rent, buy or book';
  const description = t ? t.description(place) : 'Browse all listings on Six Paths: houses, shortlets, hotel rooms, shops, offices and land in Nigeria. See photos and the full cost of each one.';
  return page > 1 ? { title: `${title.split(':')[0]}, page ${page}`, description: `Page ${page}. ${description}` } : { title, description };
}

const verbs: Record<Category, string> = {
  'house-rent': 'for rent', 'house-sale': 'for sale', shortlet: 'shortlet', hotel: 'hotel room', shop: 'for rent', office: 'for rent', land: 'for sale',
};
const per = (l: Listing) => categoryOf(l.category).unit.replace('/ ', 'per ');
const priceText = (l: Listing) => `${money(l.price)}${per(l) ? ` ${per(l)}` : ''}`;

/** The longest true title that fits, and as many facts as fit in the description. */
export function listingText(l: Listing) {
  const place = `${l.title}, ${l.city}`;
  const stay = l.category === 'shortlet' || l.category === 'hotel';
  const base = stay ? place : `${place} ${verbs[l.category]}`;
  const options = [`${base}: ${priceText(l)}`, `${base} with photos`, `${base}, Nigeria`, base, place, l.title];
  const fits = options.filter(t => t.length + SUFFIX.length <= 60);
  const title = fits.sort((a, b) => b.length - a.length)[0] ?? l.title;

  const facts = [
    l.beds > 0 && `${l.beds} bedroom${l.beds > 1 ? 's' : ''}`,
    l.baths > 0 && `${l.baths} bathroom${l.baths > 1 ? 's' : ''}`,
    l.size > 0 && `${l.size.toLocaleString('en-NG')} m²`,
  ].filter(Boolean).join(', ');
  const parts = [
    `${place}${stay ? '' : ` ${verbs[l.category]}`}.`,
    `${priceText(l)}.`,
    facts && `${facts}.`,
    ...(l.amenities.length ? [`Features: ${l.amenities.slice(0, 2).join(' and ')}.`] : []),
    'See photos, the full cost and ways to pay.',
    'See photos and the full cost.',
    'See all photos.',
  ].filter(Boolean) as string[];
  const description = parts.reduce((text, s) => (text.includes('See photos') && s.startsWith('See')) || `${text} ${s}`.trim().length > 155 ? text : `${text} ${s}`.trim(), '');
  return { title, description };
}

/** The 1200 x 630 share image made from the listing's main photo by scripts/share-images.mjs. */
export function shareImage(l: Listing): ShareImage | undefined {
  const cover = coverOf(l);
  if (cover?.src.startsWith('/api/')) return { url: cover.src, alt: cover.alt };
  return cover ? { url: cover.src.replace('/photos/', '/share/').replace(/\.\w+$/, '.jpg'), width: 1200, height: 630, alt: cover.alt } : undefined;
}

/** When the listing page last changed: the day it was added, or the end of the last lease that put it back on the market. */
export function lastChange(l: Listing, s: Pick<Store, 'leases'>) {
  return s.leases.filter(x => x.listingId === l.id && x.status === 'Ended').reduce((d, x) => (x.end > d ? x.end : d), l.createdAt);
}

export const organization = {
  '@type': 'Organization',
  '@id': `${siteUrl}/#organization`,
  name: company.name,
  legalName: company.legalName,
  description: company.tagline,
  url: siteUrl,
  logo: absolute('/icon-512.png'),
  ...(company.phone && { telephone: company.phone }),
  ...(company.email && { email: company.email }),
  ...(company.address && { address: { '@type': 'PostalAddress', streetAddress: company.address, addressCountry: 'NG' } }),
};

export const website = {
  '@type': 'WebSite',
  '@id': `${siteUrl}/#website`,
  name: company.name,
  url: siteUrl,
  inLanguage: 'en-NG',
  publisher: { '@id': organization['@id'] },
  potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: `${siteUrl}/properties?q={search_term_string}` }, 'query-input': 'required name=search_term_string' },
};

export function listingData(l: Listing, photos: { src: string }[]) {
  const url = absolute(listingPath(l));
  const unit = per(l) === 'per year' ? 'ANN' : per(l) === 'per night' ? 'DAY' : null;
  const address = { '@type': 'PostalAddress', streetAddress: l.address, addressLocality: l.city, addressCountry: 'NG' };
  const home = l.beds > 0;
  return {
    '@type': 'RealEstateListing',
    '@id': url,
    url,
    name: l.title,
    description: l.description,
    datePosted: l.createdAt,
    inLanguage: 'en-NG',
    ...(photos.length && { image: photos.map(p => absolute(p.src)) }),
    mainEntity: {
      '@type': home ? 'Accommodation' : 'Place',
      name: l.title,
      address,
      ...(home && { numberOfBedrooms: l.beds, ...(l.baths > 0 && { numberOfBathroomsTotal: l.baths }), ...(l.size > 0 && { floorSize: { '@type': 'QuantitativeValue', value: l.size, unitCode: 'MTK' } }) }),
    },
    offers: {
      '@type': 'Offer',
      url,
      price: l.price,
      priceCurrency: 'NGN',
      availability: l.status === 'Available' ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      ...(unit && { priceSpecification: { '@type': 'UnitPriceSpecification', price: l.price, priceCurrency: 'NGN', unitCode: unit } }),
      seller: { '@id': organization['@id'], '@type': 'Organization', name: company.name, url: siteUrl },
    },
  };
}
