'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { Bell, ExternalLink, KeyRound, LogOut, Menu, X, type LucideIcon } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Avatar } from '@/components/site/avatar';
import { Logo } from '@/components/site/logo';
import { ConfirmHost } from './confirm';
import { ProfileDialog } from './profile';
import { money, shortDate } from '@/lib/catalog';
import { postJson, useAction } from '@/lib/client';
import type { Notice, PublicUser } from '@/lib/types';
import type { Waiting } from '@/lib/views';

export type NavItem = { id: string; label: string; icon: LucideIcon; badge?: number };

const roleLabel = { tenant: 'Client account', agent: 'Agent account', repairer: 'Repairer account', admin: 'Administrator' };

export function useTab(items: NavItem[]) {
  const params = useSearchParams();
  const router = useRouter();
  const tab = items.some(i => i.id === params.get('tab')) ? params.get('tab')! : items[0].id;
  return [tab, (id: string) => router.replace(`/dashboard${id === items[0].id ? '' : `?tab=${id}`}`, { scroll: true })] as const;
}

export function Shell({ user, notices, items, tab, setTab, title, subtitle, actions, children }: {
  user: PublicUser; notices: Notice[]; items: NavItem[]; tab: string; setTab: (id: string) => void;
  title: string; subtitle?: string; actions?: ReactNode; children: ReactNode;
}) {
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [bell, setBell] = useState(false);
  const [profile, setProfile] = useState(false);
  const { run, busy } = useAction();
  const role = user.role === 'admin' ? (user.access ? 'Admin' : 'Super admin') : roleLabel[user.role];
  const unread = notices.filter(n => !n.read).length;

  async function signOut() {
    await postJson('/api/auth/signout', {});
    router.push('/');
    router.refresh();
  }

  const nav = (
    <nav aria-label="Dashboard" className="flex flex-col gap-1">
      {items.map(i => (
        <button key={i.id} onClick={() => { setTab(i.id); setMenu(false); }} aria-current={tab === i.id ? 'page' : undefined}
          className={`relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${tab === i.id ? 'bg-gradient-to-r from-gold/15 to-transparent text-gold-light before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-gold' : 'text-white/65 hover:bg-white/5 hover:text-white'}`}>
          <i.icon className="size-4.5 shrink-0" />
          <span className="flex-1">{i.label}</span>
          {!!i.badge && <span className="rounded-full bg-gold px-1.5 text-[0.7rem] font-semibold text-ink">{i.badge}</span>}
        </button>
      ))}
    </nav>
  );

  const side = (
    <div className="flex h-full flex-col gap-6 p-4">
      <div className="px-2 pt-1"><Logo size="sm" /></div>
      {nav}
      <div className="mt-auto space-y-1">
        {/* A full page load, because for admins the site can be at another address. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/properties" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-white/60 hover:text-white"><ExternalLink className="size-4" />Browse listings</a>
        <Link href="/forgot-password" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-white/60 hover:text-white"><KeyRound className="size-4" />Change password</Link>
        <div className="flex items-center gap-1 rounded-xl border border-white/10 p-1.5">
          <button onClick={() => { setMenu(false); setProfile(true); }} aria-label="Open your profile" className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg p-1.5 text-left hover:bg-white/5">
          <Avatar name={user.name} photo={user.photo} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-white">{user.name}</span>
            <span className="block truncate text-xs text-white/50">{role}</span>
          </span>
          </button>
          <button onClick={signOut} className="rounded-md p-1.5 text-white/60 hover:bg-white/10 hover:text-white" aria-label="Sign out" title="Sign out"><LogOut className="size-4" /></button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-background lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="grain sticky top-0 hidden h-dvh overflow-hidden border-r border-gold/15 bg-sidebar lg:block"><div className="pointer-events-none absolute -left-20 -top-20 size-72 rounded-full bg-gold/10 blur-3xl" /><div className="relative h-full">{side}</div></aside>
      {menu && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button className="absolute inset-0 bg-black/50" aria-label="Close menu" onClick={() => setMenu(false)} />
          <aside className="relative h-full w-72 bg-sidebar">{side}</aside>
        </div>
      )}
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-background/90 px-4 backdrop-blur sm:px-8">
          <button className="rounded-md p-2 lg:hidden" aria-label="Open menu" onClick={() => setMenu(true)}><Menu className="size-5" /></button>
          <div className="min-w-0 flex-1">
            <h1 className="font-display truncate text-xl font-medium">{title}</h1>
            {subtitle && <p className="hidden truncate text-xs text-muted-foreground sm:block">{subtitle}</p>}
          </div>
          {actions}
          <button onClick={() => setBell(true)} className="relative rounded-full border border-border bg-card p-2.5 hover:border-gold" aria-label={`Notifications, ${unread} unread`}>
            <Bell className="size-4.5" />
            {unread > 0 && <span className="absolute -right-0.5 -top-0.5 grid size-4.5 place-items-center rounded-full bg-gold text-[0.65rem] font-bold text-ink">{unread}</span>}
          </button>
        </header>
        <main id="main" className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-8 sm:py-8">{children}</main>
      </div>
      <ConfirmHost />
      <ProfileDialog user={user} role={role} open={profile} onClose={() => setProfile(false)} />
      <Dialog open={bell} onOpenChange={setBell}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Notifications</DialogTitle>
            <DialogDescription>{unread ? `${unread} unread` : 'You are all caught up.'}</DialogDescription>
          </DialogHeader>
          {unread > 0 && <button disabled={busy} onClick={() => run({ type: 'readNotices' })} className="self-start text-sm font-medium text-gold-dark hover:underline">Mark all as read</button>}
          <ul className="divide-y divide-border">
            {notices.length ? notices.map(n => (
              <li key={n.id} className="flex gap-3 py-3">
                <span className={`mt-1.5 size-2 shrink-0 rounded-full ${n.read ? 'bg-transparent' : 'bg-gold'}`} />
                <span><span className="block text-sm">{n.text}</span><span className="text-xs text-muted-foreground">{shortDate(n.date)}</span></span>
              </li>
            )) : <li className="py-6 text-center text-sm text-muted-foreground">No notifications yet.</li>}
          </ul>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function Stat({ label, value, hint, icon: Icon, tone = 'plain' }: { label: string; value: ReactNode; hint?: ReactNode; icon: LucideIcon; tone?: 'plain' | 'dark' | 'warn' }) {
  const styles = {
    plain: 'bg-card border-border',
    dark: 'wallet-card gold-frame border-transparent text-white',
    warn: 'bg-amber-50 border-amber-200',
  }[tone];
  return (
    <div className={`relative overflow-hidden rounded-2xl border p-5 shadow-[0_18px_40px_-34px_rgba(12,11,9,0.5)] ${styles}`}>
      <div className="flex items-center justify-between">
        <p className={`text-sm ${tone === 'dark' ? 'text-white/60' : 'text-muted-foreground'}`}>{label}</p>
        <Icon className={`size-4.5 ${tone === 'dark' ? 'text-gold-light' : 'text-gold-dark'}`} />
      </div>
      <p className={`font-display tabular mt-3 text-3xl ${tone === 'dark' ? 'text-gold-light' : ''}`}>{value}</p>
      {hint && <p className={`relative mt-1 text-xs ${tone === 'dark' ? 'text-white/55' : 'text-muted-foreground'}`}>{hint}</p>}
    </div>
  );
}

export function Panel({ title, description, action, children, className = '' }: { title: string; description?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`min-w-0 rounded-2xl border border-border bg-card shadow-[0_18px_40px_-36px_rgba(12,11,9,0.45)] ${className}`}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <h2 className="font-display text-lg font-medium">{title}</h2>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
        {action}
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Table({ head, rows, empty }: { head: string[]; rows: ReactNode[][]; empty: string }) {
  if (!rows.length) return <p className="py-6 text-center text-sm text-muted-foreground">{empty}</p>;
  return (
    <div className="-mx-5 -my-5 overflow-x-auto">
      <table className="w-full min-w-[560px] text-sm">
        <thead><tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">{head.map(h => <th key={h} className="px-5 py-3 font-medium">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className="border-b border-border last:border-0 hover:bg-muted/40">{r.map((c, j) => <td key={j} className="px-5 py-3 align-middle">{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

export function SmallButton({ children, onClick, disabled, variant = 'gold' }: { children: ReactNode; onClick?: () => void; disabled?: boolean; variant?: 'gold' | 'outline' | 'dark' | 'danger' }) {
  const v = { gold: 'btn-gold', outline: 'border border-border bg-card hover:border-ink/40', dark: 'bg-ink text-white hover:bg-ink-2', danger: 'bg-danger text-white hover:bg-error' }[variant];
  return <button disabled={disabled} onClick={onClick} className={`inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-medium disabled:opacity-50 ${v}`}>{children}</button>;
}

export function Modal({ open, onClose, title, description, children, wide }: { open: boolean; onClose: () => void; title: string; description?: string; children: ReactNode; wide?: boolean }) {
  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className={`max-h-[90vh] overflow-y-auto grid-cols-[minmax(0,1fr)] ${wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'}`}>
        <DialogHeader><DialogTitle>{title}</DialogTitle>{description && <DialogDescription>{description}</DialogDescription>}</DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

export const fieldClass = 'mt-1 h-10 w-full rounded-lg border border-input bg-card px-3 text-sm font-normal text-foreground outline-none focus:border-gold focus:ring-2 focus:ring-gold/30';
export const labelClass = 'block text-xs font-medium text-muted-foreground';

export function CloseX({ onClick }: { onClick: () => void }) {
  return <button onClick={onClick} className="rounded p-1 text-muted-foreground hover:text-foreground" aria-label="Close"><X className="size-4" /></button>;
}

const waitingText = { Pending: 'Pay and send your receipt', Review: 'We are checking it', Rejected: 'Not confirmed. Send another receipt', Done: '', Credited: '' };
/** Bank transfers that the person started and that are not finished. */
export function WaitingPayments({ list }: { list: Waiting }) {
  if (!list.length) return null;
  return (
    <Panel title="Your bank transfers" description="These payments are not finished.">
      <ul className="-my-2 divide-y divide-border">
        {list.map(p => (
          <li key={p.reference} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 text-sm">
            <span className="min-w-0 flex-1 basis-40"><span className="block truncate font-medium">{p.label}</span><span className={`block text-xs ${p.status === 'Rejected' ? 'text-red-700' : 'text-muted-foreground'}`}>{waitingText[p.status]} · {shortDate(p.at)}</span></span>
            <span className="tabular font-semibold">{money(p.amount)}</span>
            <Link href={`/payments/${p.reference}`} className="font-medium text-gold-dark hover:underline">{p.status === 'Review' ? 'View' : 'Continue'}</Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
