import Link from 'next/link';
import { Button } from '@/components/ui/button';

export const metadata = { title: 'Listing sold', robots: { index: false, follow: true } };

/** proxy.ts shows this page, with status 410, at the address of a sold listing. */
export default function SoldPage() {
  return (
    <div className="page-width flex min-h-[60vh] flex-col items-start justify-center py-(--section-space)">
      <h1 className="text-3xl font-semibold lg:text-4xl">This property is sold</h1>
      <p className="mt-4 mb-6">The listing is closed. Other properties are available.</p>
      <div className="flex flex-wrap gap-3">
        <Button asChild><Link href="/buy">Houses for sale</Link></Button>
        <Button asChild variant="outline"><Link href="/properties">View all listings</Link></Button>
      </div>
    </div>
  );
}
