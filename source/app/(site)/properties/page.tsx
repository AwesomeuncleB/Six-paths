import { Browse, browseMetadata, type Query } from '@/components/site/browse';

export const dynamic = 'force-dynamic';
type Props = { searchParams: Promise<Query> };
const place = { category: null, city: null };

export const generateMetadata = async ({ searchParams }: Props) => browseMetadata(await searchParams, place);

export default async function PropertiesPage({ searchParams }: Props) {
  return <Browse query={await searchParams} place={place} />;
}
