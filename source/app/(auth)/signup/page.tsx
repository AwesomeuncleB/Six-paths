import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { SignUpForm } from '@/components/auth/forms';
import { safeNext } from '@/lib/account';
import { find, read } from '@/lib/db';
import { listerShare, tiersOf } from '@/lib/plans';
import { currentUser } from '@/lib/session';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Create account', robots: { index: false, follow: true } };

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const { next } = await searchParams;
  if (await currentUser()) redirect(safeNext(typeof next === 'string' ? next : null));
  const [[meta]] = await read(find('meta'));
  const { commissionTotal: total } = meta.settings;
  return <Suspense><SignUpForm plans={{ tiers: tiersOf(meta.settings), total, share: total - listerShare(meta.settings, 'percentage'), ownerFee: meta.settings.ownerCommission ?? 5 }} /></Suspense>;
}
