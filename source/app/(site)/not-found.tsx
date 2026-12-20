import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="page-width flex min-h-[60vh] flex-col items-start justify-center py-(--section-space)">
      <title>Page not found | Six Paths</title>
      <h1 className="text-3xl font-semibold lg:text-4xl">We cannot find this page</h1>
      <p className="mt-4 mb-6">The address is incorrect, or the page is no longer here.</p>
      <Button asChild><Link href="/properties">View all listings</Link></Button>
    </div>
  );
}
