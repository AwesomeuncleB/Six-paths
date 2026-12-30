'use client';
import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BadgeCheck, Banknote, Building2, CalendarClock, Coins, Home, LayoutGrid, Plus, Settings2, ShieldCheck, UserCog, Users, Wrench } from 'lucide-react';
import { Modal, Panel, Shell, SmallButton, Stat, Table, fieldClass, labelClass, useTab, type NavItem } from './ui';
import { ListingForm } from './agent';
import { ListingSheet, useListingParam } from './listing-sheet';
import { TeamPanel } from './team';
import { VerificationQueue } from './verify';
import { canOpen, type Area } from '@/lib/access';
import { StatusPill } from '@/components/site/listing-card';
import { categories, categoryOf, compactMoney, daysBetween, flowOf, money, shortDate } from '@/lib/catalog';
import { useAction } from '@/lib/client';
import { planNow } from '@/lib/plans';
import type { AdminView } from '@/lib/views';

export function AdminDashboard({ view }: { view: AdminView }) {
  const { run, busy } = useAction();
  const user = (id: string | null) => view.users.find(u => u.id === id);
  const listing = (id: string | null) => view.listings.find(l => l.id === id);
  const income = view.allPayments.filter(p => !['wallet-topup', 'commission-payout', 'repair-payout', 'subscription'].includes(p.kind));
  const subscriptions = view.allPayments.filter(p => p.kind === 'subscription').reduce((s, p) => s + p.amount, 0);
  const revenue = income.reduce((s, p) => s + p.amount, 0);
  const companyCommission = view.commissions.filter(c => c.status !== 'Pending').reduce((s, c) => s + c.companyAmount, 0);
  const rentals = view.listings.filter(l => flowOf(l) === 'rent' && l.status !== 'Pending approval');
  const occupied = rentals.filter(l => l.status === 'Occupied').length;
  const openRepairs = view.repairs.filter(r => r.status !== 'Confirmed');
  const pendingListings = view.listings.filter(l => l.status === 'Pending approval');
  const pendingUsers = view.users.filter(u => u.status === 'Pending');
  const commissionsDue = view.commissions.filter(c => c.status === 'Due' && c.agentId);
  const repairPayouts = view.repairs.filter(r => r.payout === 'Due');
  const expiring = view.leases.filter(l => l.status === 'Active' && daysBetween(new Date().toISOString(), l.end) <= 90);
  const repairers = view.users.filter(u => u.role === 'repairer' && u.status === 'Active');
  const [openId, openListing, closeListing] = useListingParam();
  const opened = listing(openId);
  const openLease = opened && view.leases.find(x => x.listingId === opened.id && x.status === 'Active');
  const openBuyer = opened && view.purchases.find(x => x.listingId === opened.id);
  const net = (cost: number) => Math.round(cost * (1 - view.settings.repairFee / 100));

  const byCategory = categories.map(c => ({ name: c.short, value: income.filter(p => p.listingId && listing(p.listingId)?.category === c.id).reduce((s, p) => s + p.amount, 0) }));

  const can = (area: Area) => canOpen(view.user, area);
  const all: (NavItem & { show: boolean })[] = [
    { show: can('payouts'), id: 'overview', label: 'Overview', icon: LayoutGrid },
    { show: can('listings'), id: 'listings', label: 'Listings', icon: Building2, badge: pendingListings.length + view.leads.filter(l => l.status === 'New').length },
    { show: can('repairs'), id: 'repairs', label: 'Repairs', icon: Wrench, badge: view.repairs.filter(r => ['Reported', 'Declined', 'Completed'].includes(r.status)).length },
    { show: can('payouts'), id: 'payouts', label: 'Payouts', icon: Banknote, badge: commissionsDue.length + repairPayouts.length },
    { show: can('people'), id: 'people', label: 'People', icon: Users, badge: pendingUsers.length },
    { show: can('verification'), id: 'verification', label: 'Verification', icon: BadgeCheck, badge: view.users.reduce((t, u) => t + Object.values(u.verification ?? {}).filter(c => c?.status === 'Submitted').length, 0) },
    { show: view.boss, id: 'team', label: 'Team', icon: UserCog },
    { show: view.boss, id: 'settings', label: 'Settings', icon: Settings2 },
  ];
  const items = all.filter(i => i.show);
  const [tab, setTab] = useTab(items);
  const [adding, setAdding] = useState(false);
  const [assign, setAssign] = useState<{ id: string; repairerId: string; cost: number } | null>(null);
  const [settings, setSettings] = useState(view.settings);

  const assignRepair = (r: AdminView['repairs'][number]) => setAssign({ id: r.id, repairerId: repairers.find(x => x.trade === r.category)?.id ?? repairers[0]?.id ?? '', cost: r.cost || (r.category === 'Electrical' ? 18000 : 15000) });

  return (
    <Shell user={view.user} notices={view.notices} items={items} tab={tab} setTab={setTab}
      title={items.find(i => i.id === tab)!.label} subtitle="Six Paths operations"
      actions={can('listings') && <SmallButton onClick={() => setAdding(true)}><Plus className="size-3.5" />New listing</SmallButton>}>

      {tab === 'overview' && <>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat tone="dark" icon={Banknote} label="Payments collected" value={compactMoney(revenue)} hint={`${income.length} client payments`} />
          <Stat icon={Coins} label="Six Paths earnings" value={compactMoney(companyCommission + subscriptions)} hint={`${compactMoney(companyCommission)} commission, ${compactMoney(subscriptions)} subscriptions`} />
          <Stat icon={Home} label="Rental occupancy" value={`${rentals.length ? Math.round((occupied / rentals.length) * 100) : 0}%`} hint={`${occupied} of ${rentals.length} rentals let`} />
          <Stat icon={Wrench} label="Open repairs" value={openRepairs.length} hint={`${view.repairs.filter(r => r.status === 'Reported').length} need a repairer`} />
        </div>
        {(pendingListings.length > 0 || pendingUsers.length > 0 || commissionsDue.length + repairPayouts.length > 0) && (
          <div className="flex flex-wrap gap-2">
            {can('listings') && pendingListings.length > 0 && <button onClick={() => setTab('listings')} className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-sm text-amber-900">{pendingListings.length} listing{pendingListings.length > 1 ? 's' : ''} to approve</button>}
            {can('people') && pendingUsers.length > 0 && <button onClick={() => setTab('people')} className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-sm text-amber-900">{pendingUsers.length} account{pendingUsers.length > 1 ? 's' : ''} to review</button>}
            {commissionsDue.length + repairPayouts.length > 0 && <button onClick={() => setTab('payouts')} className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-sm text-amber-900">{commissionsDue.length + repairPayouts.length} payouts due</button>}
          </div>
        )}
        <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
          <Panel title="Payments by category">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byCategory} margin={{ left: 0, right: 8, top: 8 }}>
                  <CartesianGrid vertical={false} stroke="#ece4d3" />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={12} />
                  <YAxis tickFormatter={v => compactMoney(v)} tickLine={false} axisLine={false} fontSize={12} width={56} />
                  <Tooltip formatter={v => money(Number(v))} cursor={{ fill: '#f6eedb' }} />
                  <Bar dataKey="value" name="Collected" fill="#c9952f" radius={[6, 6, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>
          <Panel title="Leases expiring in 90 days">
            {expiring.length ? (
              <ul className="-my-2 divide-y divide-border">
                {expiring.map(l => (
                  <li key={l.id} className="flex items-center gap-3 py-3 text-sm">
                    <CalendarClock className="size-4 text-gold-dark" />
                    <span className="min-w-0 flex-1"><span className="block truncate font-medium">{listing(l.listingId)?.title}</span><span className="text-xs text-muted-foreground">{user(l.tenantId)?.name} · ends {shortDate(l.end)}</span></span>
                    <span className="whitespace-nowrap text-xs font-semibold text-amber-800">{daysBetween(new Date().toISOString(), l.end)} days</span>
                  </li>
                ))}
              </ul>
            ) : <p className="py-6 text-center text-sm text-muted-foreground">No leases ending soon.</p>}
          </Panel>
        </div>
        <Panel title="Latest payments">
          <Table head={['Date', 'Client', 'Description', 'Method', 'Amount']} empty="No payments yet."
            rows={income.slice(0, 8).map(p => [shortDate(p.date), user(p.userId)?.name ?? 'Unknown', p.label, <span key="m" className="capitalize">{p.method}</span>, <span key="a" className="tabular font-medium">{money(p.amount)}</span>])} />
        </Panel>
      </>}

      {tab === 'listings' && <>
        {pendingListings.length > 0 && (
          <Panel title="Waiting for approval">
            <Table head={['Property', 'Agent', 'Type', 'Price', '']} empty=""
              rows={pendingListings.map(l => [<button key="t" onClick={() => openListing(l.id)} className="text-left font-medium hover:underline">{l.title}</button>, user(l.agentId)?.name ?? 'Six Paths', categoryOf(l.category).label, <span key="p" className="tabular">{money(l.price)}</span>,
                <SmallButton key="a" disabled={busy} onClick={() => run({ type: 'listingStatus', id: l.id, status: 'Available' })}><ShieldCheck className="size-3.5" />Approve</SmallButton>])} />
          </Panel>
        )}
        <Panel title="All listings" description={`${view.listings.length} listings across ${categories.length} categories`} action={<SmallButton onClick={() => setAdding(true)}><Plus className="size-3.5" />New listing</SmallButton>}>
          <Table head={['Property', 'Type', 'Listed by', 'Price', 'Status']} empty="No listings."
            rows={view.listings.filter(l => l.status !== 'Pending approval').map(l => [
              <button key="t" onClick={() => openListing(l.id)} className="text-left font-medium hover:underline">{l.title}</button>, categoryOf(l.category).label, user(l.agentId)?.name ?? 'Six Paths',
              <span key="p" className="tabular">{money(l.price)}</span>,
              <select key="s" disabled={busy} value={l.status} onChange={e => run({ type: 'listingStatus', id: l.id, status: e.target.value as 'Available' })} className="h-8 rounded-lg border border-input bg-card px-2 text-xs">
                {['Available', 'Occupied', 'Reserved', 'Sold', 'Under maintenance'].map(s => <option key={s}>{s}</option>)}
              </select>])} />
        </Panel>
        <Panel title="Enquiries" description="Questions and inspection requests from the site.">
          <Table head={['Date', 'Name', 'Contact', 'Listing', 'Message', 'Status']} empty="No enquiries yet."
            rows={view.leads.map(l => [shortDate(l.createdAt), <span key="n" className="font-medium">{l.name}</span>, <span key="c" className="text-xs">{l.phone}<br />{l.email}</span>, listing(l.listingId)?.title ?? 'Removed listing', <span key="m" className="block max-w-[260px] whitespace-pre-wrap break-words text-xs">{l.message}</span>,
              <select key="s" aria-label={`Status of the enquiry from ${l.name}`} disabled={busy} value={l.status} onChange={e => run({ type: 'leadStatus', id: l.id, status: e.target.value as 'New' })} className="h-8 rounded-lg border border-input bg-card px-2 text-xs">{['New', 'Contacted', 'Closed'].map(x => <option key={x}>{x}</option>)}</select>])} />
        </Panel>
      </>}

      {tab === 'repairs' && (
        <Panel title="Repair requests" description="Assign repairers, confirm finished work and release payouts.">
          <Table head={['Reported', 'Property', 'Issue', 'Repairer', 'Fee', 'Status', '']} empty="No repairs."
            rows={view.repairs.map(r => [shortDate(r.createdAt), listing(r.listingId)?.address ?? '', <span key="i"><span className="font-medium">{r.category}</span>{r.urgency === 'Urgent' && <span className="ml-1 text-xs font-semibold text-red-700">URGENT</span>}<span className="block max-w-[220px] truncate text-xs text-muted-foreground">{r.description}</span></span>,
              user(r.repairerId)?.name ?? 'Not assigned', r.cost ? <span key="c" className="tabular">{money(r.cost)}</span> : 'Not set', <StatusPill key="s" status={r.status} />,
              ['Reported', 'Declined'].includes(r.status) ? <SmallButton key="a" onClick={() => assignRepair(r)}>Assign</SmallButton>
                : r.status === 'Completed' ? <SmallButton key="a" disabled={busy} onClick={() => run({ type: 'confirmRepair', id: r.id })}>Confirm</SmallButton>
                  : r.payout === 'Due' && can('payouts') ? <SmallButton key="a" disabled={busy} onClick={() => run({ type: 'payRepair', id: r.id })}>Pay {money(net(r.cost))}</SmallButton> : null])} />
        </Panel>
      )}

      {tab === 'payouts' && <>
        <Panel title="Agent commission due" description={`Percentage plan: the agent gets ${view.settings.agentShare}% and Six Paths gets ${view.settings.commissionTotal - view.settings.agentShare}%. Monthly plan: the agent gets the full ${view.settings.commissionTotal}%.`}>
          <Table head={['Date', 'Agent', 'Property', 'Deal', 'Agent share', 'Six Paths share', '']} empty="No commission due."
            rows={commissionsDue.map(c => [shortDate(c.date), user(c.agentId)?.name ?? '', listing(c.listingId)?.title ?? '', c.deal, <span key="a" className="tabular font-semibold">{money(c.agentAmount)}</span>, <span key="c" className="tabular">{money(c.companyAmount)}</span>,
              <SmallButton key="b" disabled={busy} onClick={() => run({ type: 'payCommission', id: c.id })}>Pay out</SmallButton>])} />
        </Panel>
        <Panel title="Repairer payouts due">
          <Table head={['Job', 'Repairer', 'Property', 'Job fee', 'Payout', '']} empty="No repairer payouts due."
            rows={repairPayouts.map(r => [r.category, user(r.repairerId)?.name ?? '', listing(r.listingId)?.address ?? '', <span key="c" className="tabular">{money(r.cost)}</span>, <span key="n" className="tabular font-semibold">{money(net(r.cost))}</span>,
              <SmallButton key="b" disabled={busy} onClick={() => run({ type: 'payRepair', id: r.id })}>Pay out</SmallButton>])} />
        </Panel>
        <Panel title="Commission ledger">
          <Table head={['Date', 'Property', 'Deal', 'Listed by', 'Deal value', 'Agent', 'Six Paths', 'Status']} empty="No commission yet."
            rows={view.commissions.map(c => [shortDate(c.date), listing(c.listingId)?.title ?? '', c.deal, user(c.agentId)?.name ?? 'Six Paths', <span key="v" className="tabular">{money(c.dealValue)}</span>, <span key="a" className="tabular">{money(c.agentAmount)}</span>, <span key="c" className="tabular">{money(c.companyAmount)}</span>, <StatusPill key="s" status={c.status} />])} />
        </Panel>
      </>}

      {tab === 'people' && (
        <Panel title="Accounts" description="Approve new repairers, or suspend an account.">
          <Table head={['Name', 'Role', 'Email', 'Phone', 'Status', '']} empty="No accounts."
            rows={view.users.filter(u => u.role !== 'admin').map(u => [<span key="n" className="font-medium">{u.name}</span>, <span key="r" className="capitalize">{u.role === 'tenant' ? 'Client' : u.role}{u.trade ? ` · ${u.trade}` : ''}{u.role === 'agent' && <span className="block text-xs normal-case text-muted-foreground">{planNow(u) === 'monthly' ? `Monthly plan until ${shortDate(u.subscription!.paidUntil)}` : 'Percentage plan'}</span>}</span>, u.email, u.phone, <StatusPill key="s" status={u.status} />,
              u.status === 'Active' ? <SmallButton key="b" variant="outline" disabled={busy} onClick={() => run({ type: 'userStatus', id: u.id, status: 'Suspended' })}>Suspend</SmallButton>
                : <SmallButton key="b" disabled={busy} onClick={() => run({ type: 'userStatus', id: u.id, status: 'Active' })}>{u.status === 'Pending' ? 'Approve' : 'Reactivate'}</SmallButton>])} />
        </Panel>
      )}

      {tab === 'settings' && (
        <Panel title="Commission and fees" description="Changes apply to new deals only.">
          <form className="grid max-w-xl gap-4 sm:grid-cols-3" onSubmit={e => { e.preventDefault(); run({ type: 'settings', ...settings }); }}>
            <label className={labelClass}>Total commission (%)<input type="number" min={0} max={50} step={0.5} className={fieldClass} value={settings.commissionTotal} onChange={e => setSettings({ ...settings, commissionTotal: Number(e.target.value) })} /></label>
            <label className={labelClass}>Agent&apos;s share (%)<input type="number" min={0} max={50} step={0.5} className={fieldClass} value={settings.agentShare} onChange={e => setSettings({ ...settings, agentShare: Number(e.target.value) })} /></label>
            <label className={labelClass}>Repair fee (%)<input type="number" min={0} max={100} step={0.5} className={fieldClass} value={settings.repairFee} onChange={e => setSettings({ ...settings, repairFee: Number(e.target.value) })} /></label>
            <label className={`${labelClass} sm:col-span-3`}>Monthly subscription for listers (₦)<input type="number" min={0} step="any" className={fieldClass} value={settings.subscriptionFee || ''} placeholder="Not set" onChange={e => setSettings({ ...settings, subscriptionFee: Number(e.target.value) })} /></label>
            <div className="rounded-xl bg-muted p-4 text-sm sm:col-span-3">
              <p><strong>Monthly plan:</strong> {settings.subscriptionFee ? `listers pay ${money(settings.subscriptionFee)} a month and keep the full ${settings.commissionTotal}%.` : 'closed. Enter a price to open it.'}</p>
              <p><strong>Percentage plan:</strong> agent gets {settings.agentShare}%, Six Paths gets {Math.max(0, settings.commissionTotal - settings.agentShare)}%.</p>
              <p><strong>Deals Six Paths handles directly:</strong> Six Paths gets {settings.commissionTotal}%.</p>
              <p><strong>Repairs:</strong> Six Paths keeps {settings.repairFee}% of each job fee (structure still to be decided).</p>
            </div>
            <div><SmallButton disabled={busy}>Save settings</SmallButton></div>
          </form>
        </Panel>
      )}

      {tab === 'settings' && (
        <Panel title="Admin activity" description="The last 100 changes and sign-ins by admins.">
          <Table head={['Date', 'Admin', 'What changed']} empty="Nothing yet."
            rows={view.activity.map(x => [new Date(x.date).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Lagos' }), x.name, x.text])} />
        </Panel>
      )}

      <ListingForm open={adding} onClose={() => setAdding(false)} agents={view.users.filter(u => u.role === 'agent' && u.status === 'Active').map(u => ({ id: u.id, name: u.name }))} />
      <Modal open={!!assign} onClose={() => setAssign(null)} title="Assign repairer" description="The repairer gets the job offer and can accept or decline.">
        {assign && <>
          <label className={labelClass}>Repairer<select className={fieldClass} value={assign.repairerId} onChange={e => setAssign({ ...assign, repairerId: e.target.value })}>{repairers.map(r => <option key={r.id} value={r.id}>{r.name} · {r.trade}</option>)}</select></label>
          <label className={labelClass}>Job fee (₦)<input type="number" min={0} className={fieldClass} value={assign.cost} onChange={e => setAssign({ ...assign, cost: Number(e.target.value) })} /></label>
          <SmallButton disabled={busy || !assign.repairerId} onClick={async () => { if (await run({ type: 'assignRepair', ...assign })) setAssign(null); }}>Assign job</SmallButton>
        </>}
      </Modal>
      {tab === 'team' && <TeamPanel admins={view.users.filter(u => u.role === 'admin')} me={view.user.id} />}
      {tab === 'verification' && <VerificationQueue users={view.users} />}

      <ListingSheet listing={opened} onClose={closeListing} facts={opened ? [
        ['Listed by', user(opened.agentId)?.name ?? 'Six Paths (direct)'],
        ['Enquiries', `${view.leads.filter(x => x.listingId === opened.id && x.status === 'New').length} new, ${view.leads.filter(x => x.listingId === opened.id).length} in total`],
        [openBuyer ? 'Buyer' : 'Tenant', user(openLease?.tenantId ?? openBuyer?.userId ?? null)?.name ?? 'None yet'],
        ['Occupied until', openLease ? shortDate(openLease.end) : 'Not set'],
        ...(can('payouts') ? [['Income from it', money(view.allPayments.filter(p => p.listingId === opened.id && !['commission-payout', 'repair-payout'].includes(p.kind)).reduce((t, p) => t + p.amount, 0))],
        ['Six Paths commission', money(view.commissions.filter(c => c.listingId === opened.id && c.status !== 'Pending').reduce((t, c) => t + c.companyAmount, 0))]] as [string, string][] : []),
      ] : []}>
        {can('listings') && opened?.status === 'Pending approval' && <div className="mt-4"><SmallButton disabled={busy} onClick={() => run({ type: 'listingStatus', id: opened.id, status: 'Available' })}><ShieldCheck className="size-3.5" />Approve listing</SmallButton></div>}
      </ListingSheet>
    </Shell>
  );
}
