'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Building2, Eye, EyeOff, Hammer, KeyRound, LoaderCircle, ShieldCheck, UserRound } from 'lucide-react';
import { postJson } from '@/lib/client';

const input = 'mt-1.5 h-11 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/30';
const label = 'block text-sm font-medium';

function safeNext(v: string | null) {
  return v && v.startsWith('/') && !v.startsWith('//') ? v : '/dashboard';
}

function PasswordInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input {...props} type={show ? 'text' : 'password'} className={`${input} pr-11`} />
      <button type="button" onClick={() => setShow(!show)} className="absolute right-2 top-1/2 mt-[3px] -translate-y-1/2 rounded p-1.5 text-muted-foreground hover:text-foreground" aria-label={show ? 'Hide password' : 'Show password'}>
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

export function SignInForm({ demo, demoPassword }: { demo: { email: string; label: string; name: string }[]; demoPassword: string }) {
  const router = useRouter();
  const next = safeNext(useSearchParams().get('next'));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  async function signIn(e: string, p: string, key: string) {
    setBusy(key); setError('');
    try {
      await postJson('/api/auth/signin', { email: e, password: p });
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in.');
      setBusy(null);
    }
  }

  return (
    <>
      <p className="eyebrow eyebrow-line text-gold-dark">Members</p>
      <h1 className="font-display mt-3 text-4xl font-medium">Welcome back</h1>
      <p className="mt-1 text-muted-foreground">Sign in to your Six Paths account.</p>
      <form className="mt-8 space-y-4" onSubmit={e => { e.preventDefault(); signIn(email, password, 'form'); }}>
        <label className={label}>Email<input className={input} type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} /></label>
        <label className={label}>Password<PasswordInput autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></label>
        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button disabled={!!busy} className="btn-gold inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg text-sm disabled:opacity-60">{busy === 'form' && <LoaderCircle className="size-4 animate-spin" />}Sign in</button>
      </form>
      <p className="mt-5 text-center text-sm text-muted-foreground">New to Six Paths? <Link href={`/signup${next !== '/dashboard' ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-medium text-gold-dark hover:underline">Create an account</Link></p>

      {demo.length > 0 && <section className="mt-10 rounded-2xl border border-dashed border-gold/60 bg-accent/60 p-4">
        <p className="eyebrow text-gold-dark">Demo accounts</p>
        <p className="mt-1 text-xs text-muted-foreground">Try each dashboard with sample data. One click signs you in.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {demo.map(d => (
            <button key={d.email} disabled={!!busy} onClick={() => signIn(d.email, demoPassword, d.email)} className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2 text-left text-sm hover:border-gold disabled:opacity-60">
              <span><span className="block font-medium">{d.label}</span><span className="text-xs text-muted-foreground">{d.name}</span></span>
              {busy === d.email && <LoaderCircle className="size-4 animate-spin" />}
            </button>
          ))}
        </div>
      </section>}
    </>
  );
}

const roles = [
  { id: 'tenant', icon: UserRound, title: 'Client / tenant', detail: 'Rent, book, or buy' },
  { id: 'agent', icon: Building2, title: 'Agent / realtor', detail: 'List and earn commission' },
  { id: 'owner', icon: KeyRound, title: 'Property owner', detail: 'List your own property' },
  { id: 'repairer', icon: Hammer, title: 'Repairer', detail: 'Take repair jobs' },
] as const;

export const trades = ['Plumbing', 'Electrical', 'Painting & finishing', 'Carpentry', 'General repairs'];

export function SignUpForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get('next'));
  const initialRole = roles.some(r => r.id === params.get('role')) ? (params.get('role') as 'tenant') : 'tenant';
  const [f, setF] = useState({ role: initialRole as string, name: '', email: '', phone: '', password: '', trade: trades[0] });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      await postJson('/api/auth/signup', { ...f, trade: f.role === 'repairer' ? f.trade : undefined });
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create your account.');
      setBusy(false);
    }
  }

  return (
    <>
      <p className="eyebrow eyebrow-line text-gold-dark">Join Six Paths</p>
      <h1 className="font-display mt-3 text-4xl font-medium">Create your account</h1>
      <p className="mt-1 text-muted-foreground">It takes less than a minute.</p>
      <form className="mt-8 space-y-4" onSubmit={submit}>
        <fieldset>
          <legend className={label}>I am joining as</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {roles.map(r => (
              <label key={r.id} className={`flex cursor-pointer flex-col gap-1 rounded-xl border p-3 text-sm transition-colors ${f.role === r.id ? 'border-gold bg-accent ring-1 ring-gold' : 'border-border bg-card hover:border-ink/30'}`}>
                <input type="radio" name="role" className="sr-only" checked={f.role === r.id} onChange={() => setF({ ...f, role: r.id })} />
                <r.icon className="size-5 text-gold-dark" />
                <span className="font-medium">{r.title}</span>
                <span className="text-xs text-muted-foreground">{r.detail}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className={label}>Full name<input className={input} required minLength={2} autoComplete="name" value={f.name} onChange={set('name')} /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={label}>Email<input className={input} type="email" required autoComplete="email" value={f.email} onChange={set('email')} /></label>
          <label className={label}>Phone<input className={input} type="tel" required minLength={7} autoComplete="tel" value={f.phone} onChange={set('phone')} /></label>
        </div>
        {f.role === 'repairer' && (
          <label className={label}>Trade
            <select className={input} value={f.trade} onChange={set('trade')}>{trades.map(t => <option key={t}>{t}</option>)}</select>
          </label>
        )}
        <label className={label}>Password<PasswordInput required minLength={8} autoComplete="new-password" value={f.password} onChange={set('password')} /><span className="mt-1 block text-xs font-normal text-muted-foreground">At least 8 characters.</span></label>
        <p className="flex gap-2 rounded-lg bg-muted p-3 text-xs text-muted-foreground"><ShieldCheck className="size-4 shrink-0" />{{
          tenant: 'Before you rent or buy, we will verify your email, phone and a government ID.',
          agent: 'Before your listings go live, we will verify your email, phone, ID, address, agency details and written authority to market each property.',
          owner: 'Before your listings go live, we will verify your email, phone, ID, address and proof of ownership.',
          repairer: 'Repairer accounts are reviewed by Six Paths. We will verify your email, phone, ID and address before you take jobs.',
        }[f.role as 'tenant']}</p>
        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button disabled={busy} className="btn-gold inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg text-sm disabled:opacity-60">{busy && <LoaderCircle className="size-4 animate-spin" />}Create account</button>
      </form>
      <p className="mt-5 text-center text-sm text-muted-foreground">Already have an account? <Link href="/signin" className="font-medium text-gold-dark hover:underline">Sign in</Link></p>
    </>
  );
}
