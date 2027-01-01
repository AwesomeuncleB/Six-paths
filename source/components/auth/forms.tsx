'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Building2, CircleAlert, Eye, EyeOff, Hammer, KeyRound, ShieldCheck, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MIN_PASSWORD, normalizePhone, safeNext } from '@/lib/account';
import type { ActionResult } from '@/lib/actions';
import { money } from '@/lib/catalog';
import { postJson } from '@/lib/client';
import { FREE_LISTINGS, type Tier } from '@/lib/plans';

const input = 'focus-ring mt-1 h-11 w-full rounded-input border border-line-input bg-surface px-3 text-base font-normal';
const label = 'block text-sm font-semibold';
const link = 'focus-ring rounded-input text-gold-dark underline underline-offset-4 hover:text-text';

/** Two clear choices at the top of both screens: people with an account, and new people. */
function AuthSwitch({ on, next }: { on: 'signin' | 'signup'; next: string }) {
  const q = next !== '/dashboard' ? `?next=${encodeURIComponent(next)}` : '';
  const tab = 'focus-ring flex min-h-11 flex-1 items-center justify-center rounded-input px-3 text-sm font-semibold text-text-muted transition-colors hover:text-text aria-[current=page]:bg-surface aria-[current=page]:text-text aria-[current=page]:shadow-float';
  return (
    <nav aria-label="Account" className="mb-8 flex gap-1 rounded-card bg-cream-2 p-1">
      <Link href={`/signin${q}`} aria-current={on === 'signin' ? 'page' : undefined} className={tab}>I have an account</Link>
      <Link href={`/signup${q}`} aria-current={on === 'signup' ? 'page' : undefined} className={tab}>I am new here</Link>
    </nav>
  );
}

/** The frame that sign in, create account and reset password share. */
function AuthPage({ title, text, children, foot, top }: { title: string; text: string; children: React.ReactNode; foot?: React.ReactNode; top?: React.ReactNode }) {
  return (
    <>
      {top}
      <h1 className="text-3xl font-semibold">{title}</h1>
      <p className="mt-2 text-text-muted">{text}</p>
      {children}
      {foot && <p className="mt-6 text-center text-sm text-text-muted">{foot}</p>}
    </>
  );
}

function FormError({ children }: { children: string }) {
  return <p role="alert" className="flex gap-2 rounded-card border border-error-line bg-error-soft p-3 text-sm text-error"><CircleAlert aria-hidden className="size-5 shrink-0" strokeWidth={1.5} />{children}</p>;
}

function PasswordField({ name, hint, extra, ...props }: { name: string; hint?: string; extra?: React.ReactNode } & React.InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4"><label htmlFor="password" className={label}>{name}</label>{extra}</div>
      <div className="relative mt-1">
        <input {...props} id="password" name="password" required maxLength={200} type={show ? 'text' : 'password'} aria-describedby={hint ? 'password-hint' : undefined} className={`${input} mt-0 pr-12`} />
        <button type="button" onClick={() => setShow(!show)} className="focus-ring absolute right-0 top-0 grid size-11 cursor-pointer place-items-center rounded-input text-text-muted hover:text-text" aria-label={show ? 'Hide password' : 'Show password'}>
          {show ? <EyeOff className="size-5" strokeWidth={1.5} /> : <Eye className="size-5" strokeWidth={1.5} />}
        </button>
      </div>
      {hint && <p id="password-hint" className="mt-1 text-sm text-text-muted">{hint}</p>}
    </div>
  );
}

function CodeField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return <label className={label}>6-digit code<input className={`${input} tabular`} name="code" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} title="6 digits" required autoFocus value={value} onChange={e => onChange(e.target.value)} /></label>;
}

/** Sends a form and keeps its error and busy state. On success the page changes, so the button stays busy. */
function useSubmit() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  async function send(url: string, body: object, done: (reply: { needCode?: boolean }) => void, key = 'form') {
    setBusy(key); setError('');
    try {
      const reply = await postJson<{ needCode?: boolean; go?: string }>(url, body);
      // The account belongs to the other address: the admin site, or the main one.
      if (reply.go) return window.location.assign(reply.go);
      done(reply);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
      setBusy('');
    }
  }
  return { error, setError, busy, setBusy, send };
}

export function SignInForm({ demo, demoPassword, team = false }: { demo: { email: string; label: string; name: string }[]; demoPassword: string; team?: boolean }) {
  const router = useRouter();
  const next = safeNext(useSearchParams().get('next'));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState<string | null>(null);
  const { error, setError, busy, setBusy, send } = useSubmit();
  const signIn = (e: string, p: string, key?: string) => send('/api/auth/signin', { email: e, password: p, code: code ?? undefined }, r => {
    if (r.needCode) { setCode(''); setBusy(''); return; }
    router.push(next); router.refresh();
  }, key);

  if (code !== null) return (
    <AuthPage title="Check your email" text={`We sent a 6-digit code to ${email}. It works for 10 minutes.`}>
      <form className="mt-8 space-y-4" onSubmit={e => { e.preventDefault(); signIn(email, password); }}>
        <CodeField value={code} onChange={setCode} />
        {error && <FormError>{error}</FormError>}
        <Button type="submit" className="w-full" loading={!!busy}>Sign in</Button>
        <Button type="button" variant="link" className="w-full text-sm" onClick={() => { setCode(null); setError(''); }}>Back</Button>
      </form>
    </AuthPage>
  );

  return (
    <AuthPage title={team ? 'Team sign-in' : 'Welcome back'} text={team ? 'For Six Paths admins only.' : 'Sign in to your Six Paths account.'} top={!team && <AuthSwitch on="signin" next={next} />}
      foot={!team && <>New to Six Paths? <Link href={`/signup${next !== '/dashboard' ? `?next=${encodeURIComponent(next)}` : ''}`} className={link}>Create an account</Link></>}>
      <form className="mt-8 space-y-4" onSubmit={e => { e.preventDefault(); signIn(email, password); }}>
        <label className={label}>Email<input className={input} name="email" type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} /></label>
        <PasswordField name="Password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} extra={<Link href="/forgot-password" className={`text-sm ${link}`}>Forgot password?</Link>} />
        {error && <FormError>{error}</FormError>}
        <Button type="submit" className="w-full" loading={busy === 'form'} disabled={!!busy}>Sign in</Button>
      </form>
      {demo.length > 0 && <section aria-labelledby="demo" className="mt-8 rounded-card border border-line bg-cream p-4">
        <h2 id="demo" className="font-semibold">Demo accounts</h2>
        <p className="mt-1 text-sm text-text-muted">Try each dashboard with sample data. One click signs you in.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {demo.map(d => (
            <Button key={d.email} type="button" variant="outline" loading={busy === d.email} disabled={!!busy} onClick={() => signIn(d.email, demoPassword, d.email)} className="h-auto justify-start py-2 text-left text-sm">
              <span><span className="block">{d.label}</span><span className="font-normal text-text-muted">{d.name}</span></span>
            </Button>
          ))}
        </div>
      </section>}
    </AuthPage>
  );
}

/** Email first, then the code and a new password. */
export function ResetForm({ open, email: known }: { open: boolean; email: string }) {
  const router = useRouter();
  const [email, setEmail] = useState(known);
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const { error, busy, setBusy, setError, send } = useSubmit();
  const foot = known ? <Link href="/dashboard" className={link}>Back to my dashboard</Link> : <Link href="/signin" className={link}>Back to sign in</Link>;
  if (!open) return <AuthPage title="Reset your password" text="Password reset by email is not open yet. Contact Six Paths and we will help you." foot={foot}><Button asChild variant="outline" className="mt-6"><Link href="/contact">Contact us</Link></Button></AuthPage>;
  if (!sent) return (
    <AuthPage title={known ? 'Change your password' : 'Reset your password'} text="We will email you a 6-digit code." foot={foot}>
      <form className="mt-8 space-y-4" onSubmit={e => { e.preventDefault(); send('/api/auth/forgot', { email }, () => { setSent(true); setBusy(''); }); }}>
        <label className={label}>Email<input className={input} name="email" type="email" autoComplete="username" required readOnly={!!known} value={email} onChange={e => setEmail(e.target.value)} /></label>
        {error && <FormError>{error}</FormError>}
        <Button type="submit" className="w-full" loading={!!busy}>Send code</Button>
      </form>
    </AuthPage>
  );
  return (
    <AuthPage title="Set a new password" text={`If ${email} has an account, a code is on its way. It works for 10 minutes.`} foot={foot}>
      <form className="mt-8 space-y-4" onSubmit={e => { e.preventDefault(); send('/api/auth/reset', { email, code, password }, () => { router.push('/dashboard'); router.refresh(); }); }}>
        <input type="hidden" name="username" autoComplete="username" value={email} readOnly />
        <CodeField value={code} onChange={setCode} />
        <PasswordField name="New password" autoComplete="new-password" minLength={MIN_PASSWORD} hint={`At least ${MIN_PASSWORD} characters. Other devices will be signed out.`} value={password} onChange={e => setPassword(e.target.value)} />
        {error && <FormError>{error}</FormError>}
        <Button type="submit" className="w-full" loading={!!busy}>Save password</Button>
        <Button type="button" variant="link" className="w-full text-sm" onClick={() => { setSent(false); setError(''); setCode(''); }}>Send a new code</Button>
      </form>
    </AuthPage>
  );
}

const roles = [
  { id: 'tenant', icon: UserRound, title: 'Client or tenant', detail: 'Rent, book or buy' },
  { id: 'agent', icon: Building2, title: 'Agent', detail: 'List and earn commission' },
  { id: 'owner', icon: KeyRound, title: 'Property owner', detail: 'List your own property' },
  { id: 'repairer', icon: Hammer, title: 'Repairer', detail: 'Take repair jobs' },
] as const;

export const trades = ['Plumbing', 'Electrical', 'Painting & finishing', 'Carpentry', 'General repairs'];

/** What agents and owners can choose. `share` is what Six Paths keeps of a deal without a monthly plan, in percent. */
export type PlanChoice = { tiers: Tier[]; share: number; total: number; ownerFee?: number };

export function SignUpForm({ plans }: { plans: PlanChoice }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get('next'));
  const initialRole = roles.some(r => r.id === params.get('role')) ? (params.get('role') as 'tenant') : 'tenant';
  const [f, setF] = useState({ role: initialRole as string, name: '', email: '', phone: '', password: '', trade: trades[0] });
  const { error, setError, busy, send } = useSubmit();
  const [plan, setPlan] = useState<'free' | Tier['id']>('free');
  const [leaving, setLeaving] = useState(false);
  const lister = f.role === 'agent' || f.role === 'owner';
  const tier = lister ? plans.tiers.find(t => t.id === plan) : undefined;
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!normalizePhone(f.phone)) return setError('Enter a phone number such as 0803 123 4567.');
    send('/api/auth/signup', { ...f, trade: f.role === 'repairer' ? f.trade : undefined }, async () => {
      if (!tier) { router.push(next); router.refresh(); return; }
      setLeaving(true);
      // The account is ready. This opens the payment for the plan. If it cannot open, the plans are in the dashboard.
      const paying = await postJson<ActionResult>('/api/action', { type: 'payPlan', tier: tier.id, amount: tier.price, method: 'transfer' }).catch(() => null);
      window.location.assign(paying?.checkoutUrl ?? '/dashboard?tab=plan');
    });
  }

  return (
    <AuthPage title="Create your account" text="It takes less than a minute." top={<AuthSwitch on="signup" next={next === '/dashboard' && ['agent', 'owner'].includes(params.get('role') ?? '') ? '/dashboard?tab=listings' : next} />}
      foot={<>Already have an account? <Link href={`/signin${next !== '/dashboard' ? `?next=${encodeURIComponent(next)}` : ''}`} className={link}>Sign in</Link></>}>
      <form className="mt-8 space-y-4" onSubmit={submit}>
        <fieldset>
          <legend className={label}>I am joining as</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {roles.map(r => (
              <label key={r.id} className="relative flex cursor-pointer flex-col gap-1 rounded-card border border-line-input bg-surface p-3 text-sm transition-colors hover:border-text has-checked:border-text has-checked:bg-cream-2 has-checked:ring-1 has-checked:ring-text has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gold-dark">
                <input type="radio" name="role" className="sr-only" checked={f.role === r.id} onChange={() => setF({ ...f, role: r.id })} />
                <r.icon aria-hidden className="size-5 text-gold-dark" strokeWidth={1.5} />
                <span className="font-semibold">{r.title}</span>
                <span className="text-text-muted">{r.detail}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className={label}>Full name<input className={input} name="name" required minLength={2} maxLength={100} autoComplete="name" value={f.name} onChange={set('name')} /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={label}>Email<input className={input} name="email" type="email" required autoComplete="email" value={f.email} onChange={set('email')} /></label>
          <label className={label}>Phone<input className={input} name="phone" type="tel" required autoComplete="tel" placeholder="0803 123 4567" value={f.phone} onChange={set('phone')} /></label>
        </div>
        {f.role === 'repairer' && (
          <label className={label}>Trade
            <select className={input} name="trade" value={f.trade} onChange={set('trade')}>{trades.map(t => <option key={t}>{t}</option>)}</select>
          </label>
        )}
        {lister && (
          <fieldset>
            <legend className={label}>Your plan</legend>
            <div className="mt-2 grid gap-2">
              {[{ id: 'free' as const, title: f.role === 'agent' ? 'Commission' : 'Free', price: money(0), text: f.role === 'agent' ? `No limit on listings. You earn ${plans.total - plans.share}% of each deal, and Six Paths keeps ${plans.share}%.` : `${FREE_LISTINGS} active listing. Six Paths keeps ${plans.ownerFee ?? 5}% of each deal.` },
                ...plans.tiers.map(t => ({ id: t.id, title: t.name, price: `${money(t.price)} / month`, text: `Up to ${t.limit} active listings. ${f.role === 'owner' ? 'Six Paths takes no commission.' : `You keep the full ${plans.total}% commission.`}` }))].map(o => (
                <label key={o.id} className="flex cursor-pointer items-start gap-3 rounded-card border border-line-input bg-surface p-3 text-sm transition-colors hover:border-text has-checked:border-text has-checked:bg-cream-2 has-checked:ring-1 has-checked:ring-text has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gold-dark">
                  <input type="radio" name="plan" className="mt-0.5 size-5 shrink-0 accent-ink outline-none" checked={plan === o.id} onChange={() => { setPlan(o.id); setError(''); }} />
                  <span className="min-w-0 flex-1"><span className="flex flex-wrap justify-between gap-x-3 font-semibold"><span>{o.title}</span><span className="tabular">{o.price}</span></span><span className="text-text-muted">{o.text}</span></span>
                </label>
              ))}
            </div>
            <p className="mt-2 rounded-card border border-dashed border-line-input p-3 text-sm"><strong className="font-semibold">Enterprise:</strong> for more than {plans.tiers[2].limit} active listings, <Link href="/contact" className={link}>contact us</Link>. Start free, and we set up your plan.</p>
            <p className="mt-2 text-sm text-text-muted">{tier ? 'You pay after you create your account. The plan starts when we confirm the payment. Until then, you are on ' + (f.role === 'agent' ? 'commission.' : 'the Free plan.') : f.role === 'agent' ? 'You pay nothing to list. We take our share when a deal closes.' : 'Start free. You can choose a plan later, when you want to add more listings.'}</p>
          </fieldset>
        )}
        <PasswordField name="Password" autoComplete="new-password" minLength={MIN_PASSWORD} hint={`At least ${MIN_PASSWORD} characters.`} value={f.password} onChange={set('password')} />
        <p className="flex gap-2 rounded-card bg-cream-2 p-3 text-sm"><ShieldCheck aria-hidden className="size-5 shrink-0" strokeWidth={1.5} />{{
          tenant: 'Before you rent or buy, we will verify your email, phone and a government ID.',
          agent: 'Before your listings go live, we will verify your email, phone, ID, address, agency details and written authority to market each property.',
          owner: 'Before your listings go live, we will verify your email, phone, ID, address and proof of ownership.',
          repairer: 'Repairer accounts are reviewed by Six Paths. We will verify your email, phone, ID and address before you take jobs.',
        }[f.role as 'tenant']}</p>
        {error && <FormError>{error}</FormError>}
        {/already exists/.test(error) && <Button asChild variant="outline" className="w-full"><Link href={`/signin${next !== '/dashboard' ? `?next=${encodeURIComponent(next)}` : ''}`}>Sign in to my account</Link></Button>}
        <Button type="submit" className="w-full" loading={!!busy || leaving}>{tier ? 'Create account and pay' : 'Create account'}</Button>
      </form>
    </AuthPage>
  );
}
