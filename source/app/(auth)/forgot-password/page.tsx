import { ResetForm } from '@/components/auth/forms';
import { currentUser } from '@/lib/session';
import { messenger } from '@/lib/messenger';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Reset your password', robots: { index: false, follow: true } };

/** Also open to signed-in people, who use it to change their password. */
export default async function ForgotPasswordPage() {
  const session = await currentUser();
  const open = !messenger.simulated('email') || process.env.NODE_ENV !== 'production';
  return <ResetForm open={open} email={session?.user.email ?? ''} />;
}
