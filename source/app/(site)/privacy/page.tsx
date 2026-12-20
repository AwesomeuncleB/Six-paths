import { InfoPage } from '@/components/site/info-page';

// Placeholder text. Remove the noindex rule when the real text is ready.
export const metadata = {
  title: 'Privacy',
  description: 'How Six Paths collects, uses and protects your personal data.',
  alternates: { canonical: '/privacy' },
  robots: { index: false, follow: true },
};

export default function PrivacyPage() {
  return (
    <InfoPage path="/privacy" title="Privacy">
      <p>We are writing this page. It will tell you what data we collect, why we need it and how you can remove it.</p>
    </InfoPage>
  );
}
