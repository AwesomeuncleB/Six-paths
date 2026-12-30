import type { MetadataRoute } from 'next';
import { categories, cities } from '@/lib/catalog';
import { allOpen } from '@/lib/listings';
import { absolute, lastChange } from '@/lib/seo';
import type { Listing } from '@/lib/types';
import { browsePath, listingPath, MIN_CITY_LISTINGS } from '@/lib/urls';

export const dynamic = 'force-dynamic';

/** Only pages that search engines can index. The company pages join when their real text is ready. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const open = await allOpen();
  const entry = (path: string, listings: Listing[]) => ({
    url: absolute(path),
    ...(listings.length && { lastModified: listings.reduce((d, l) => (lastChange(l) > d ? lastChange(l) : d), '') }),
  });
  return [
    entry('/', open),
    entry('/properties', open),
    ...categories.flatMap(c => {
      const inType = open.filter(l => l.category === c.id);
      if (!inType.length) return [];
      const places = cities.map(city => ({ city, found: inType.filter(l => l.city === city) })).filter(x => x.found.length >= MIN_CITY_LISTINGS);
      return [entry(browsePath({ category: c.id }), inType), ...places.map(x => entry(browsePath({ category: c.id, city: x.city }), x.found))];
    }),
    ...open.map(l => entry(listingPath(l), [l])),
  ];
}
