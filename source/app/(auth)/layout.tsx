import { Logo } from '@/components/site/logo';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <aside className="grain relative hidden flex-col justify-between overflow-hidden bg-ink p-10 text-white lg:flex">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1600&q=70" alt="" className="slow-zoom absolute inset-0 h-full w-full object-cover opacity-30" />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/70 via-ink/80 to-ink" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_55%,rgba(212,166,62,0.22),transparent)]" />
        <div className="relative"><Logo /></div>
        <div className="relative text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-full.png" alt="Six Paths Assets Ltd: real estate, development, management, consultation" className="fade-up mx-auto w-full max-w-md drop-shadow-[0_20px_50px_rgba(0,0,0,0.6)]" />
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
