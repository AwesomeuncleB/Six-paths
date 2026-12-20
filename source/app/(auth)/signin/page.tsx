import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { SignInForm } from '@/components/auth/forms';
import { currentUser } from '@/lib/session';
import { DEMO_PASSWORD, demoAccounts } from '@/lib/seed';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Sign in', robots: { index: false, follow: true } };

export default async function SignInPage() {
  if (await currentUser()) redirect('/dashboard');
  // Demo sign-ins are shown unless turned off with HIDE_DEMO_ACCOUNTS=1 (do that before going live).
  const demo = process.env.HIDE_DEMO_ACCOUNTS === '1' ? [] : demoAccounts.map(d => ({ email: d.email, label: d.label, name: d.name }));
  return <Suspense><SignInForm demo={demo} demoPassword={demo.length ? DEMO_PASSWORD : ''} /></Suspense>;
}
