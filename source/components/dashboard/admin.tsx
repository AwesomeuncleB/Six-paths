'use client';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BadgeCheck, Banknote, Building2, CalendarClock, Coins, Home, LayoutGrid, Plus, Settings2, ShieldCheck, UserCog, Users, Wrench } from 'lucide-react';
import { Modal, Panel, Shell, SmallButton, Stat, Table, fieldClass, labelClass, useTab, type NavItem } from './ui';
import { ListingForm } from './agent';
import { ListingSheet, useListingParam } from './listing-sheet';
import { AccountCell, OwnerPayouts } from './owed';
import { AccountPanel } from './account';
import { PagedPanel } from './paged';
import { PricePanel } from './price';
import { PeoplePanel } from './people';
import { BankPanel, ReceiptsPanel } from './receipts';
import { TeamPanel } from './team';
import { VerificationQueue } from './verify';
import { canOpen, type Area } from '@/lib/access';
import { tiersOf } from '@/lib/plans';
import { StatusPill } from '@/components/site/listing-card';
import { categories, categoryOf, compactMoney, daysBetween, flowOf, money, shortDate } from '@/lib/catalog';
import type { AdminListing } from '@/lib/admin-lists';
import { CHANGED, postJson, useAction } from '@/lib/client';
import type { Listing, Repair } from '@/lib/types';
import type { AdminView } from '@/lib/views';

export function AdminDashboard({ view }: { view: AdminView }) {
  const { run, busy } = useAction();
  const { badges, overview: o } = view;
  const [openId, openListing, closeListing] = useListingParam();
  const net = (cost: number) => Math.round(cost * (1 - view.settings.repairFee / 100));

  const can = (area: Area) => canOpen(view.user, area);
  const all: (NavItem & { show: boolean })[] = [
    { show: can('payouts'), id: 'overview', label: 'Overview', icon: LayoutGrid },
    { show: can('listings'), id: 'listings', label: 'Listings', icon: Building2, badge: badges.pendingListings + badges.newLeads },
    { show: can('repairs'), id: 'repairs', label: 'Repairs', icon: Wrench, badge: badges.repairs },
    { show: can('payouts'), id: 'payouts', label: 'Payments', icon: Banknote, badge: badges.payouts + badges.receipts },
    { show: can('people'), id: 'people', label: 'People', icon: Users, badge: badges.people },
    { show: can('verification'), id: 'verification', label: 'Verification', icon: BadgeCheck, badge: badges.reviews },
    { show: view.boss, id: 'team', label: 'Team', icon: UserCog },
    { show: view.boss, id: 'settings', label: 'Settings', icon: Settings2 },
  ];
  const items = all.filter(i => i.show);
  const [tab, setTab] = useTab(items);
  const [adding, setAdding] = useState(false);
  const [assign, setAssign] = useState<{ id: string; repairerId: string; cost: number } | null>(null);
  const [settings, setSettings] = useState({ ...view.settings, tiers: tiersOf(view.settings) });

  const assignRepair = (r: Repair) => setAssign({ id: r.id, repairerId: view.repairers.find(x => x.trade === r.category)?.id ?? view.repairers[0]?.id ?? '', cost: r.cost || (r.category === 'Electrical' ? 18000 : 15000) });

  return (
    <Shell user={view.user} notices={view.notices} items={items} tab={tab} setTab={setTab}
      title={items.find(i => i.id === tab)!.label} subtitle="Six Paths operations"
      actions={can('listings') && <SmallButton onClick={() => setAdding(true)}><Plus className="size-3.5" />New listing</SmallButton>}>

      {tab === 'overview' && o && <>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat tone="dark" icon={Banknote} label="Payments collected" value={compactMoney(o.revenue)} hint={`${o.payments.toLocaleString('en-NG')} client payments`} />
          <Stat icon={Coins} label="Six Paths earnings" value={compactMoney(o.commission + o.subscriptions)} hint={`${compactMoney(o.commission)} commission, ${compactMoney(o.subscriptions)} subscriptions`} />
          <Stat icon={Home} label="Rental occupancy" value={`${o.rentals ? Math.round((o.occupied / o.rentals) * 100) : 0}%`} hint={`${o.occupied} of ${o.rentals} rentals let`} />
          <Stat icon={Wrench} label="Open repairs" value={o.openRepairs} hint={`${o.unassigned} need a repairer`} />
        </div>
        {badges.pendingListings + badges.people + badges.payouts + badges.receipts > 0 && (
          <div className="flex flex-wrap gap-2">
            {badges.receipts > 0 && <button onClick={() => setTab('payouts')} className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-sm text-amber-900">{badges.receipts} payment{badges.receipts > 1 ? 's' : ''} to confirm</button>}
            {badges.pendingListings > 0 && <button onClick={() => setTab('listings')} className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-sm text-amber-900">{badges.pendingListings} listing{badges.pendingListings > 1 ? 's' : ''} to approve</button>}
            {badges.people > 0 && <button onClick={() => setTab('people')} className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-sm text-amber-900">{badges.people} account{badges.people > 1 ? 's' : ''} to review</button>}
            {badges.payouts > 0 && <button onClick={() => setTab('payouts')} className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-sm text-amber-900">{badges.payouts} payout{badges.payouts > 1 ? 's' : ''} due</button>}
          </div>
        )}
        <Panel title="Payments by category">
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={categories.map(c => ({ name: c.short, value: o.byCategory[c.id] }))} margin={{ left: 0, right: 8, top: 8 }}>
              <CartesianGrid vertical={false} stroke="#ece4d3" />
              <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={12} />
              <YAxis tickFormatter={v => compactMoney(v)} tickLine={false} axisLine={false} fontSize={12} width={56} />
              <Tooltip formatter={v => money(Number(v))} cursor={{ fill: '#f6eedb' }} />
              <Bar dataKey="value" name="Collected" fill="#c9952f" radius={[6, 6, 0, 0]} maxBarSize={44} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        </Panel>
        <PagedPanel kind="expiring" title="Leases expiring in 90 days" head={['Property', 'Tenant', 'Ends', 'Days left']} empty="No leases ending soon."
          row={(l, p) => [<span key="t" className="font-medium">{p.places[l.listingId]?.title}</span>, p.people[l.tenantId] ?? '', shortDate(l.end), <span key="d" className="font-semibold text-amber-800">{daysBetween(new Date().toISOString(), l.end)}</span>]} />
        <PagedPanel kind="payments" title="Latest payments" head={['Date', 'Client', 'Description', 'Method', 'Amount']} empty="No payments yet."
          row={(x, p) => [shortDate(x.date), p.people[x.userId] ?? 'Unknown', x.label, <span key="m" className="capitalize">{x.method}</span>, <span key="a" className="tabular font-medium">{money(x.amount)}</span>]} />
      </>}

      {tab === 'listings' && <>
        <PagedPanel kind="pendingListings" hideEmpty title="Waiting for approval" head={['Property', 'Agent', 'Type', 'Price', '']} empty=""
          row={(l, p) => [<button key="t" onClick={() => openListing(l.id)} className="text-left font-medium hover:underline">{l.title}</button>, p.people[l.agentId ?? ''] ?? 'Six Paths', categoryOf(l.category).label, <span key="p" className="tabular">{money(l.price)}</span>,
            <SmallButton key="a" disabled={busy} onClick={() => run({ type: 'listingStatus', id: l.id, status: 'Available' }, { confirm: approveListing(l) })}><ShieldCheck className="size-3.5" />Approve</SmallButton>]} />
        <PagedPanel kind="listings" title="All listings" search="Title, area, city or description" action={<SmallButton onClick={() => setAdding(true)}><Plus className="size-3.5" />New listing</SmallButton>} head={['Property', 'Type', 'Listed by', 'Price', 'Status']} empty="No listings."
          row={(l, p) => [
            <button key="t" onClick={() => openListing(l.id)} className="text-left font-medium hover:underline">{l.title}</button>, categoryOf(l.category).label, <span key="b">{p.people[l.agentId ?? ''] ?? 'Six Paths'}{(l.hidden || l.off) && <span className="block text-xs text-red-700">{l.hidden ? 'Hidden: lister suspended' : 'Turned off'}</span>}</span>,
            <span key="p" className="tabular">{money(l.price)}</span>,
            <select key="s" aria-label={`Status of ${l.title}`} disabled={busy} value={l.status} onChange={e => { const status = e.target.value as 'Available'; run({ type: 'listingStatus', id: l.id, status }, { confirm: { title: `Change this to ${status}?`, text: `${l.title} is ${l.status} now. ${statusText[status]}`, button: `Change to ${status}`, danger: status !== 'Available' } }); }} className="h-8 rounded-lg border border-input bg-card px-2 text-xs">
              {['Available', 'Occupied', 'Reserved', 'Sold', 'Under maintenance'].map(s => <option key={s}>{s}</option>)}
            </select>]} />
        <PagedPanel kind="leads" title="Enquiries" description="Questions and inspection requests from the site." head={['Date', 'Name', 'Contact', 'Listing', 'Message', 'Status']} empty="No enquiries yet."
          row={(l, p) => [shortDate(l.createdAt), <span key="n" className="font-medium">{l.name}</span>, <span key="c" className="text-xs">{l.phone}<br />{l.email}</span>, p.places[l.listingId]?.title ?? 'Removed listing', <span key="m" className="block max-w-[260px] whitespace-pre-wrap break-words text-xs">{l.message}</span>,
            <select key="s" aria-label={`Status of the enquiry from ${l.name}`} disabled={busy} value={l.status} onChange={e => run({ type: 'leadStatus', id: l.id, status: e.target.value as 'New' })} className="h-8 rounded-lg border border-input bg-card px-2 text-xs">{['New', 'Contacted', 'Closed'].map(x => <option key={x}>{x}</option>)}</select>]} />
      </>}

      {tab === 'repairs' && (
        <PagedPanel kind="repairs" title="Repair requests" description="Assign repairers, confirm finished work and release payouts." head={['Reported', 'Property', 'Issue', 'Repairer', 'Fee', 'Status', '']} empty="No repairs."
          row={(r, p) => [shortDate(r.createdAt), p.places[r.listingId]?.address ?? '', <span key="i"><span className="font-medium">{r.category}</span>{r.urgency === 'Urgent' && <span className="ml-1 text-xs font-semibold text-red-700">URGENT</span>}<span className="block max-w-[220px] truncate text-xs text-muted-foreground">{r.description}</span></span>,
            p.people[r.repairerId ?? ''] ?? 'Not assigned', r.cost ? <span key="c" className="tabular">{money(r.cost)}</span> : 'Not set', <StatusPill key="s" status={r.status} />,
            ['Reported', 'Declined'].includes(r.status) ? <SmallButton key="a" onClick={() => assignRepair(r)}>Assign</SmallButton>
              : r.status === 'Completed' ? <SmallButton key="a" disabled={busy} onClick={() => run({ type: 'confirmRepair', id: r.id }, { confirm: { title: 'Confirm this repair?', text: `You confirm that the work is finished. ${money(net(r.cost))} is then due to the repairer.`, button: 'Confirm repair' } })}>Confirm</SmallButton>
                : r.payout === 'Due' && can('payouts') ? <SmallButton key="a" disabled={busy} onClick={() => run({ type: 'payRepair', id: r.id }, { confirm: paidOut(money(net(r.cost)), p.people[r.repairerId ?? ''] ?? 'the repairer') })}>Pay {money(net(r.cost))}</SmallButton> : null]} />
      )}

      {tab === 'payouts' && <>
        <ReceiptsPanel bank={view.settings.bank} />
        <OwnerPayouts holding={view.holding} />
        <PagedPanel kind="commissionsDue" title="Agent commission due" description={`On commission: the agent gets ${view.settings.agentShare}% and Six Paths gets ${view.settings.commissionTotal - view.settings.agentShare}%. Monthly plan: the agent gets the full ${view.settings.commissionTotal}%.`} head={['Date', 'Agent', 'Property', 'Deal', 'Agent share', 'Six Paths share', 'Pay into', '']} empty="No commission due."
          row={(c, p) => [shortDate(c.date), p.people[c.agentId ?? ''] ?? '', p.places[c.listingId]?.title ?? '', c.deal, <span key="a" className="tabular font-semibold">{money(c.agentAmount)}</span>, <span key="c" className="tabular">{money(c.companyAmount)}</span>,
            <AccountCell key="t" to={p.accounts[c.id]} />, <SmallButton key="b" disabled={busy} onClick={() => run({ type: 'payCommission', id: c.id }, { confirm: paidOut(money(c.agentAmount), p.people[c.agentId ?? ''] ?? 'the agent') })}>Pay out</SmallButton>]} />
        <PagedPanel kind="repairPayouts" title="Repairer payouts due" head={['Job', 'Repairer', 'Property', 'Job fee', 'Payout', 'Pay into', '']} empty="No repairer payouts due."
          row={(r, p) => [r.category, p.people[r.repairerId ?? ''] ?? '', p.places[r.listingId]?.address ?? '', <span key="c" className="tabular">{money(r.cost)}</span>, <span key="n" className="tabular font-semibold">{money(net(r.cost))}</span>,
            <AccountCell key="t" to={p.accounts[r.id]} />, <SmallButton key="b" disabled={busy} onClick={() => run({ type: 'payRepair', id: r.id }, { confirm: paidOut(money(net(r.cost)), p.people[r.repairerId ?? ''] ?? 'the repairer') })}>Pay out</SmallButton>]} />
        <PagedPanel kind="commissions" title="Commission ledger" head={['Date', 'Property', 'Deal', 'Listed by', 'Deal value', 'Agent', 'Six Paths', 'Status']} empty="No commission yet."
          row={(c, p) => [shortDate(c.date), p.places[c.listingId]?.title ?? '', c.deal, p.people[c.agentId ?? ''] ?? 'Six Paths', <span key="v" className="tabular">{money(c.dealValue)}</span>, <span key="a" className="tabular">{money(c.agentAmount)}</span>, <span key="c" className="tabular">{money(c.companyAmount)}</span>, <StatusPill key="s" status={c.status} />]} />
      </>}

      {tab === 'people' && <PeoplePanel boss={view.boss} />}

      {tab === 'settings' && (
        <Panel title="Commission and fees" description="Changes apply to new deals only.">
          <form className="grid max-w-xl gap-4 sm:grid-cols-3" onSubmit={e => { e.preventDefault(); run({ type: 'settings', commissionTotal: settings.commissionTotal, agentShare: settings.agentShare, ownerCommission: settings.ownerCommission ?? 5, repairFee: settings.repairFee, tiers: settings.tiers.map(t => ({ id: t.id, price: t.price, limit: t.limit })) }, { confirm: { title: 'Save these settings?', text: `Commission: ${settings.commissionTotal}%, agent share ${settings.agentShare}%, owner commission ${settings.ownerCommission ?? 5}%.\nRepair fee: ${settings.repairFee}%.\n${settings.tiers.map(t => `${t.name}: ${money(t.price)} for ${t.limit} listings.`).join('\n')}\n\nThey apply to every new deal and payment.`, button: 'Save settings' } }); }}>
            <label className={labelClass}>Total commission (%)<input type="number" min={0} max={50} step={0.5} className={fieldClass} value={settings.commissionTotal} onChange={e => setSettings({ ...settings, commissionTotal: Number(e.target.value) })} /></label>
            <label className={labelClass}>Agent&apos;s share (%)<input type="number" min={0} max={50} step={0.5} className={fieldClass} value={settings.agentShare} onChange={e => setSettings({ ...settings, agentShare: Number(e.target.value) })} /></label>
            <label className={labelClass}>Owner commission (%)<input type="number" min={0} max={50} step={0.5} className={fieldClass} value={settings.ownerCommission ?? 5} onChange={e => setSettings({ ...settings, ownerCommission: Number(e.target.value) })} /></label>
            <label className={labelClass}>Repair fee (%)<input type="number" min={0} max={100} step={0.5} className={fieldClass} value={settings.repairFee} onChange={e => setSettings({ ...settings, repairFee: Number(e.target.value) })} /></label>
            <fieldset className="sm:col-span-3">
              <legend className={labelClass}>Monthly plans for agents and owners</legend>
              <div className="mt-1 divide-y divide-border rounded-xl border border-border bg-card">
                {settings.tiers.map((t, i) => {
                  const set = (k: 'price' | 'limit', v: string) => setSettings({ ...settings, tiers: settings.tiers.map((x, n) => (n === i ? { ...x, [k]: Number(v) } : x)) });
                  return (
                    <div key={t.id} className="grid grid-cols-[5rem_1fr_1fr] items-end gap-3 p-3">
                      <span className="pb-2.5 text-sm font-medium">{t.name}</span>
                      <label className={labelClass}>Price a month (₦)<input required type="number" min={1000} step={1} className={fieldClass} value={t.price || ''} onChange={e => set('price', e.target.value)} /></label>
                      <label className={labelClass}>Active listings<input required type="number" min={1} step={1} className={fieldClass} value={t.limit || ''} onChange={e => set('limit', e.target.value)} /></label>
                    </div>
                  );
                })}
              </div>
            </fieldset>
            <div className="rounded-xl bg-muted p-4 text-sm sm:col-span-3">
              <p><strong>Monthly plans:</strong> listers pay a fixed price and keep the full {settings.commissionTotal}%. A new price applies to the next payment.</p>
              <p><strong>No monthly plan:</strong> agents list without a limit, and owners have one active listing. An agent gets {settings.agentShare}%, Six Paths gets {Math.max(0, settings.commissionTotal - settings.agentShare)}%. Owners pay Six Paths {settings.ownerCommission ?? 5}% per deal.</p>
              <p><strong>Deals Six Paths handles directly:</strong> Six Paths gets {settings.commissionTotal}%.</p>
              <p><strong>Repairs:</strong> Six Paths keeps {settings.repairFee}% of each job fee (structure still to be decided).</p>
            </div>
            <div><SmallButton disabled={busy}>Save settings</SmallButton></div>
          </form>
        </Panel>
      )}

      {tab === 'settings' && (
        <Panel title="Bank account for transfers" description="Customers see this account when they pay."><BankPanel bank={view.settings.bank} /></Panel>
      )}
      {tab === 'settings' && (
        <PagedPanel kind="activity" title="Admin activity" description="Changes and sign-ins by admins, newest first." head={['Date', 'Admin', 'What changed']} empty="Nothing yet."
          row={x => [new Date(x.date).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Lagos' }), x.name, x.text]} />
      )}

      <ListingForm open={adding} onClose={() => setAdding(false)} agents={view.agents} />
      <Modal open={!!assign} onClose={() => setAssign(null)} title="Assign repairer" description="The repairer gets the job offer and can accept or decline.">
        {assign && <>
          <label className={labelClass}>Repairer<select className={fieldClass} value={assign.repairerId} onChange={e => setAssign({ ...assign, repairerId: e.target.value })}>{view.repairers.map(r => <option key={r.id} value={r.id}>{r.name} · {r.trade}</option>)}</select></label>
          <label className={labelClass}>Job fee (₦)<input type="number" min={0} className={fieldClass} value={assign.cost} onChange={e => setAssign({ ...assign, cost: Number(e.target.value) })} /></label>
          <SmallButton disabled={busy || !assign.repairerId} onClick={async () => { if (await run({ type: 'assignRepair', ...assign })) setAssign(null); }}>Assign job</SmallButton>
        </>}
      </Modal>
      {tab === 'team' && <TeamPanel admins={view.admins} me={view.user.id} />}
      {tab === 'verification' && <VerificationQueue />}

      {openId && <OpenListing key={openId} id={openId} onClose={closeListing} approve={can('listings')} />}
    </Shell>
  );
}

const statusText: Record<string, string> = {
  Available: 'Clients can then rent, book or buy it.', Occupied: 'Clients can no longer rent or book it.', Reserved: 'Clients can no longer pay for it.', Sold: 'It leaves the market. The lister can no longer change it.', 'Under maintenance': 'Clients can no longer rent or book it.',
};
const approveListing = (l: Listing) => ({ title: 'Approve this listing?', text: `${l.title}, ${money(l.price)} ${categoryOf(l.category).unit}.\nClients can see it and pay for it at once.`, button: 'Approve listing' });
/** Payouts are records. The site does not send money. */
const paidOut = (amount: string, who: string) => ({ title: `Did you send ${amount}?`, text: `This records that you paid ${amount} to ${who}. The site does not send the money, so send it from your bank first. You cannot undo this.`, button: 'Yes, I sent it' });

/** One listing with its facts. It loads by itself, because the listing can be on any page of the list. */
function OpenListing({ id, onClose, approve }: { id: string; onClose: () => void; approve: boolean }) {
  const { run, busy } = useAction();
  const [x, setX] = useState<AdminListing | null>(null);
  useEffect(() => {
    let current = true;
    const load = () => postJson<AdminListing>('/api/admin/listing', { id }).then(r => { if (current) setX(r); }, e => { toast.error(e instanceof Error ? e.message : 'Listing not found.'); if (current) onClose(); });
    load();
    window.addEventListener(CHANGED, load);
    return () => { current = false; window.removeEventListener(CHANGED, load); };
    // `onClose` is new at each render, but it always does the same thing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  return (
    <ListingSheet listing={x?.listing} onClose={onClose} facts={x ? [
      ['Listed by', x.agent ?? 'Six Paths (direct)'],
      ['Enquiries', `${x.leads.fresh} new, ${x.leads.all} in total`],
      [x.sold ? 'Buyer' : 'Tenant', x.holder ?? 'None yet'],
      ['Occupied until', x.until ? shortDate(x.until) : 'Not set'],
      ...(x.money ? [['Income from it', money(x.money.income)], ['Six Paths commission', money(x.money.commission)]] as [string, string][] : []),
    ] : []}>
      {approve && x?.listing.status === 'Pending approval' && <div className="mt-4"><SmallButton disabled={busy} onClick={() => run({ type: 'listingStatus', id, status: 'Available' }, { confirm: approveListing(x.listing) })}><ShieldCheck className="size-3.5" />Approve listing</SmallButton></div>}
      {approve && x && !x.ownLister && <div className="mt-5"><AccountPanel payee={x.listing.payee} listing={x.listing} title="Property owner's bank account" text={x.listing.agentId ? 'The owner gets the money for this property here.' : 'Add it when the property belongs to somebody else. Without it, the site treats the property as your own.'} /></div>}
      {approve && x && x.listing.status !== 'Sold' && <PricePanel key={x.listing.price} listing={x.listing} admin />}
    </ListingSheet>
  );
}
