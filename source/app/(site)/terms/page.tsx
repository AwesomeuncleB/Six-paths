import { InfoPage } from '@/components/site/info-page';

// Placeholder text. Remove the noindex rule when the real text is ready.
export const metadata = {
  title: 'Terms',
  description: 'The terms for using the Six Paths website and for payments made on it.',
  alternates: { canonical: '/terms' },
  robots: { index: false, follow: true },
};

export default function TermsPage() {
  return (
    <InfoPage path="/terms" title="Terms">
      <p>We are writing this page. It will give the terms for the site, for listings and for payments.</p>
    </InfoPage>
  );
}
