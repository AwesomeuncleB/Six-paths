import Link from 'next/link';
import { InfoPage } from '@/components/site/info-page';

// Placeholder text. Remove the noindex rule when the real text is ready.
export const metadata = {
  title: 'Help',
  description: 'Help with renting, buying, booking and payments on Six Paths.',
  alternates: { canonical: '/help' },
  robots: { index: false, follow: true },
};

export default function HelpPage() {
  return (
    <InfoPage path="/help" title="Help">
      <p>We are writing this page. It will answer questions about listings, payments, repairs and accounts.</p>
      <p>If you have an account, you can report a repair from <Link href="/dashboard" className="focus-ring text-gold-dark underline underline-offset-4">your dashboard</Link>.</p>
    </InfoPage>
  );
}
