import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { SignUpForm } from '@/components/auth/forms';
import { currentUser } from '@/lib/session';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Create account', robots: { index: false, follow: true } };

export default async function SignUpPage() {
  if (await currentUser()) redirect('/dashboard');
  return <Suspense><SignUpForm /></Suspense>;
}
