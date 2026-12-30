import { Suspense } from 'react';
import { SiteHeader } from '@/components/site/header';
import { SiteFooter } from '@/components/site/footer';
import { currentUser } from '@/lib/session';

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const me = await currentUser();
  const user = me && { name: me.name, role: me.role, photo: me.photo };
  return (
    <>
      <Suspense fallback={<div className="h-(--header-height) border-b border-line bg-surface" />}><SiteHeader user={user} /></Suspense>
      <main id="main">{children}</main>
      <SiteFooter />
    </>
  );
}
