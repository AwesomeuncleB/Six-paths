import Link from 'next/link';
import { cookies } from 'next/headers';
import { InfoPage } from '@/components/site/info-page';
import { ListingCard } from '@/components/site/listing-card';
import { Button } from '@/components/ui/button';
import { parseSaved, SAVED_COOKIE } from '@/lib/saved';
import { getStore } from '@/lib/store';
import { publicListings } from '@/lib/views';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Saved listings', robots: { index: false, follow: true } };

export default async function SavedPage() {
  const ids = parseSaved((await cookies()).get(SAVED_COOKIE)?.value);
  const listings = publicListings(await getStore());
  const saved = ids.map(id => listings.find(l => l.id === id)).filter(l => !!l);
  return (
    <InfoPage path="/saved" title="Saved listings" wide>
      {saved.length ? <>
        <p>We keep this list on this device only.</p>
        <div className="grid gap-(--gutter) sm:grid-cols-2 lg:grid-cols-3">{saved.map(l => <ListingCard key={l.id} listing={l} headingLevel="h2" />)}</div>
      </> : <>
        <p>You have no saved listings. Select the heart on a listing to save it.</p>
        <Button asChild><Link href="/properties">View all listings</Link></Button>
      </>}
    </InfoPage>
  );
}
