import { notFound } from 'next/navigation';
import { Browse, browseMetadata, type Query } from '@/components/site/browse';
import { cityFromSlug, typeFromSlug } from '@/lib/urls';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ type: string; city?: string[] }>; searchParams: Promise<Query> };

/** /rent or /hotels/kaduna. Any other address that has no page of its own also lands here and gets a 404. proxy.ts sends a city with too few listings to the type page. */
async function placeOf(params: Props['params']) {
  const { type, city = [] } = await params;
  const category = typeFromSlug(type);
  const name = city.length ? cityFromSlug(city[0]) : null;
  if (!category || city.length > 1 || (city.length && !name)) notFound();
  return { category, city: name };
}

export const generateMetadata = async ({ params, searchParams }: Props) => browseMetadata(await searchParams, await placeOf(params));

export default async function TypePage({ params, searchParams }: Props) {
  return <Browse query={await searchParams} place={await placeOf(params)} />;
}
