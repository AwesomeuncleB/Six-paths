import { publicListings } from '@/lib/views';
import type { MetadataRoute } from 'next';
import { categories, cities } from '@/lib/catalog';
import { absolute, lastChange } from '@/lib/seo';
import { getStore } from '@/lib/store';
import type { Listing } from '@/lib/types';
import { browsePath, hasCityPage, listingPath } from '@/lib/urls';

export const dynamic = 'force-dynamic';

/** Only pages that search engines can index. The company pages join when their real text is ready. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const store = await getStore();
  const open = publicListings(store).filter(l => l.status === 'Available');
  const entry = (path: string, listings: Listing[]) => ({
    url: absolute(path),
    ...(listings.length && { lastModified: listings.map(l => lastChange(l, store)).sort().at(-1) }),
  });
  return [
    entry('/', open),
    entry('/properties', open),
    ...categories.flatMap(c => {
      const inType = open.filter(l => l.category === c.id);
      if (!inType.length) return [];
      return [
        entry(browsePath({ category: c.id }), inType),
        ...cities.filter(city => hasCityPage(open, c.id, city)).map(city => entry(browsePath({ category: c.id, city }), inType.filter(l => l.city === city))),
      ];
    }),
    ...open.map(l => entry(listingPath(l), [l])),
  ];
}
