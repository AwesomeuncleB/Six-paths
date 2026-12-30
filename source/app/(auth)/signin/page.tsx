import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { SignInForm } from '@/components/auth/forms';
import { demoOpen } from '@/lib/auth';
import { safeNext } from '@/lib/account';
import { currentUser } from '@/lib/session';
import { DEMO_PASSWORD, demoAccounts } from '@/lib/seed';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Sign in', robots: { index: false, follow: true } };

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const { next } = await searchParams;
  if (await currentUser()) redirect(safeNext(typeof next === 'string' ? next : null));
  // Demo accounts close with HIDE_DEMO_ACCOUNTS=1, and by themselves when Monnify goes live. On a hosted site the demo admin needs DEMO_ADMIN=on.
  const demo = demoAccounts.filter(d => demoOpen(d.email)).map(d => ({ email: d.email, label: d.label, name: d.name }));
  return <Suspense><SignInForm demo={demo} demoPassword={demo.length ? DEMO_PASSWORD : ''} /></Suspense>;
}
