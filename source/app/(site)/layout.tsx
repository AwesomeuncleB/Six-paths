import { Suspense } from 'react';
import { SiteHeader } from '@/components/site/header';
import { SiteFooter } from '@/components/site/footer';
import { currentUser } from '@/lib/session';

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const session = await currentUser();
  const user = session ? { name: session.user.name } : null;
  return (
    <>
      <Suspense fallback={<div className="h-16 bg-ink" />}><SiteHeader user={user} /></Suspense>
      <main id="main">{children}</main>
      <SiteFooter />
    </>
  );
}
