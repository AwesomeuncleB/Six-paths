import { Suspense } from 'react';
import { SiteHeader } from '@/components/site/header';
import { SiteFooter } from '@/components/site/footer';
import { currentUser } from '@/lib/session';

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const session = await currentUser();
  const user = session ? { name: session.user.name, role: session.user.role, photo: session.user.photo } : null;
  return (
    <>
      <Suspense fallback={<div className="h-(--header-height) border-b border-line bg-surface" />}><SiteHeader user={user} /></Suspense>
      <main id="main">{children}</main>
      <SiteFooter />
    </>
  );
}
