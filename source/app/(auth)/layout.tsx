import Image from 'next/image';
import { Logo } from '@/components/site/logo';
import { heroPhoto } from '@/lib/listing-photos';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <aside className="hidden flex-col gap-8 bg-cream-2 p-8 lg:flex">
        <Logo colour="dark" />
        <div className="relative min-h-0 flex-1 overflow-hidden rounded-photo"><Image src={heroPhoto.src} alt="" fill sizes="50vw" className="object-cover" /></div>
        <p>One account for renting, booking, buying, listing and repairs.</p>
      </aside>
      <main id="main" className="flex flex-col bg-background">
        <div className="flex items-center justify-between border-b border-line bg-surface px-4 py-3 lg:hidden"><Logo size="sm" colour="dark" /></div>
        <div className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </main>
    </div>
  );
}
