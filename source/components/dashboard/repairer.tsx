'use client';
import { useState } from 'react';
import { BadgeCheck, CalendarCheck, Coins, Hammer, Inbox, MapPin, Phone, ShieldCheck, Star, Wallet, Wrench } from 'lucide-react';
import { VerificationPanel, VerifyBanner } from './verify';
import { verificationProgress } from '@/lib/verification';
import { Modal, Panel, Shell, SmallButton, Stat, Table, fieldClass, labelClass, useTab, type NavItem } from './ui';
import { StatusPill } from '@/components/site/listing-card';
import { DAY, money, shortDate } from '@/lib/catalog';
import { useAction } from '@/lib/client';
import type { RepairerView } from '@/lib/views';

export function RepairerDashboard({ view }: { view: RepairerView }) {
  const { run, busy } = useAction();
  const fee = view.settings.repairFee;
  const net = (cost: number) => Math.round(cost * (1 - fee / 100));
  const place = (id: string) => view.listings.find(l => l.id === id);
  const offers = view.jobs.filter(j => j.status === 'Assigned');
  const active = view.jobs.filter(j => ['Accepted', 'In progress'].includes(j.status));
  const waiting = view.jobs.filter(j => j.status === 'Completed');
  const done = view.jobs.filter(j => j.status === 'Confirmed');
  const { paid } = view;
  const due = view.jobs.filter(j => j.payout === 'Due').reduce((s, j) => s + net(j.cost), 0);
  const pending = view.user.status !== 'Active';

  const items: NavItem[] = [
    { id: 'jobs', label: 'Jobs', icon: Wrench, badge: offers.length },
    { id: 'earnings', label: 'Earnings', icon: Wallet },
    { id: 'verify', label: 'Verification', icon: ShieldCheck, badge: verificationProgress(view.user).total - verificationProgress(view.user).done },
  ];
  const [tab, setTab] = useTab(items);
  const [accepting, setAccepting] = useState<string | null>(null);
  const [date, setDate] = useState(() => new Date(Date.now() + DAY).toISOString().slice(0, 10));

  const JobCard = ({ j }: { j: RepairerView['jobs'][number] }) => {
    const l = place(j.listingId);
    return (
      <li className="rounded-xl border border-border p-4">
        <div className="flex flex-wrap items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-ink text-gold-light"><Hammer className="size-4.5" /></span>
          <div className="min-w-0 flex-1">
            <p className="font-medium">{j.category}{j.urgency === 'Urgent' && <span className="ml-2 text-xs font-semibold text-red-700">URGENT</span>}</p>
            <p className="text-sm text-muted-foreground">{j.description}</p>
            <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{l?.address}, {l?.city}</span>
              {j.scheduledFor && <span className="inline-flex items-center gap-1"><CalendarCheck className="size-3.5" />Visit {shortDate(j.scheduledFor)}</span>}
            </p>
          </div>
          <div className="text-right">
            <p className="tabular font-semibold">{money(net(j.cost))}</p>
            <StatusPill status={j.status === 'Assigned' ? 'New offer' : j.status === 'Completed' ? 'Awaiting confirmation' : j.status} />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {j.status === 'Assigned' && <>
            <SmallButton disabled={busy || pending} onClick={() => setAccepting(j.id)}>Accept and schedule</SmallButton>
            <SmallButton variant="outline" disabled={busy || pending} onClick={() => run({ type: 'repairStep', id: j.id, to: 'Declined' }, { confirm: { title: 'Decline this job?', text: 'Six Paths then gives it to another repairer.', button: 'Decline job', danger: true } })}>Decline</SmallButton>
          </>}
          {j.status === 'Accepted' && <SmallButton disabled={busy} onClick={() => run({ type: 'repairStep', id: j.id, to: 'In progress' })}>Start work</SmallButton>}
          {j.status === 'In progress' && <SmallButton disabled={busy} onClick={() => run({ type: 'repairStep', id: j.id, to: 'Completed' }, { confirm: { title: 'Is the work complete?', text: 'The client is asked to confirm it.', button: 'Yes, it is complete' } })}>Mark as complete</SmallButton>}
        </div>
      </li>
    );
  };

  return (
    <Shell user={view.user} notices={view.notices} items={items} tab={tab} setTab={setTab}
      title={tab === 'jobs' ? `Hello, ${view.user.name.split(' ')[0]}` : items.find(i => i.id === tab)!.label}
      subtitle={`${view.user.trade ?? 'Repairs'} · contracted by Six Paths`}>
      {pending && <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><strong>Your account is under review.</strong> Six Paths checks every repairer before assigning jobs. We will notify you once you are approved.</div>}

      {tab === 'jobs' && <>
        <VerifyBanner user={view.user} onOpen={() => setTab('verify')} />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat tone="dark" icon={Inbox} label="New job offers" value={offers.length} hint="Accept or decline" />
          <Stat icon={Wrench} label="Active jobs" value={active.length} hint={`${waiting.length} awaiting confirmation`} />
          <Stat icon={Coins} label="Payout due" value={money(due)} hint="For confirmed jobs" />
          <Stat icon={Star} label="Rating" value={view.user.rating ? view.user.rating.toFixed(1) : 'New'} hint={`${done.length} jobs completed`} />
        </div>
        <Panel title="Job offers" description="Jobs Six Paths has assigned to you.">
          {offers.length ? <ul className="space-y-3">{offers.map(j => <JobCard key={j.id} j={j} />)}</ul> : <p className="py-4 text-center text-sm text-muted-foreground">No new offers right now.</p>}
        </Panel>
        <Panel title="In progress">
          {[...active, ...waiting].length ? <ul className="space-y-3">{[...active, ...waiting].map(j => <JobCard key={j.id} j={j} />)}</ul> : <p className="py-4 text-center text-sm text-muted-foreground">No active jobs.</p>}
        </Panel>
        <Panel title="Completed jobs">
          <Table head={['Job', 'Address', 'Date', 'Your pay', 'Payout']} empty="No completed jobs yet."
            rows={done.map(j => [j.category, place(j.listingId)?.address ?? '', shortDate(j.history.at(-1)?.date ?? j.createdAt), <span key="a" className="tabular">{money(net(j.cost))}</span>, <StatusPill key="p" status={j.payout} />])} />
        </Panel>
      </>}

      {tab === 'earnings' && <>
        <div className="grid gap-4 sm:grid-cols-3">
          <Stat tone="dark" icon={BadgeCheck} label="Paid to you" value={money(paid)} />
          <Stat icon={Coins} label="Due" value={money(due)} hint="Paid by Six Paths after the job is confirmed" />
          <Stat icon={Wrench} label="Jobs in pipeline" value={money([...offers, ...active, ...waiting].reduce((s, j) => s + net(j.cost), 0))} />
        </div>
        <Panel title="Commission structure">
          <p className="text-sm text-muted-foreground">Six Paths currently takes <strong className="text-foreground">{fee}%</strong> of each job fee. The final structure is still being decided, and you will be notified before it changes. Job fees above are shown after the Six Paths fee.</p>
        </Panel>
        <Panel title="Payout history">
          <Table head={['Date', 'Job', 'Reference', 'Amount']} empty="No payouts yet."
            rows={view.payments.filter(p => p.kind === 'repair-payout').map(p => [shortDate(p.date), p.label, <span key="r" className="font-mono text-xs">{p.reference}</span>, <span key="a" className="tabular font-medium">{money(p.amount)}</span>])} />
        </Panel>
        <p className="flex items-center gap-2 text-xs text-muted-foreground"><Phone className="size-3.5" />Payouts go to the bank account on your profile. Contact Six Paths to update it.</p>
      </>}

      <Modal open={!!accepting} onClose={() => setAccepting(null)} title="Accept job" description="Pick the day you will visit. The tenant will be notified.">
        <label className={labelClass}>Visit date<input type="date" min={new Date().toISOString().slice(0, 10)} value={date} onChange={e => setDate(e.target.value)} className={fieldClass} /></label>
        <SmallButton disabled={busy} onClick={async () => { if (await run({ type: 'repairStep', id: accepting!, to: 'Accepted', scheduledFor: date })) setAccepting(null); }}>Accept job</SmallButton>
      </Modal>
      {tab === 'verify' && <VerificationPanel user={view.user} />}
    </Shell>
  );
}
