import { Logo } from '@/components/site/logo';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <aside className="hero-grid relative hidden flex-col justify-between overflow-hidden bg-ink p-10 text-white lg:flex">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_60%,rgba(212,166,62,0.18),transparent)]" />
        <div className="relative"><Logo /></div>
        <div className="relative text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-full.png" alt="Six Paths Assets Ltd: real estate, development, management, consultation" className="mx-auto w-full max-w-md" />
        </div>
        <p className="relative text-sm text-white/50">One account for renting, booking, buying, listing and repairs.</p>
      </aside>
      <main id="main" className="flex flex-col bg-background">
        <div className="flex items-center justify-between bg-ink px-4 py-3 lg:hidden"><Logo size="sm" /></div>
        <div className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </main>
    </div>
  );
}
