'use client';
import { useState } from 'react';
import { BadgePercent, Building2, CheckCircle2, Clock, Coins, CreditCard, LayoutGrid, MessageSquare, Plus, ShieldCheck, Power } from 'lucide-react';
import { VerificationPanel, VerifyBanner } from './verify';
import { PlanPanel, Room, UpgradeDialog } from './plan';
import { AccountPanel } from './account';
import { OwedList } from './owed';
import { PricePanel } from './price';
import { listerShare, planNow, planOf, tierNow, unitsOf } from '@/lib/plans';
import { verificationProgress } from '@/lib/verification';
import { PhotoPicker } from './photo-picker';
import { ListingSheet, useListingParam } from './listing-sheet';
import { WaitingPayments, Modal, Panel, Shell, SmallButton, Stat, Table, fieldClass, labelClass, useTab, type NavItem } from './ui';
import { StatusPill } from '@/components/site/listing-card';
import { categories, categoryOf, money, shortDate } from '@/lib/catalog';
import { useAction } from '@/lib/client';
import type { AgentView } from '@/lib/views';
import type { Category } from '@/lib/types';

export function AgentDashboard({ view }: { view: AgentView }) {
  const { run, busy } = useAction();
  const sum = (s: string) => view.totals[s] ?? 0;
  const earned = sum('Paid'), due = sum('Due'), pending = sum('Pending');
  const live = view.listings.filter(l => l.status !== 'Pending approval');
  const newLeads = view.leads.filter(l => l.status === 'New').length;
  const title = (id: string) => view.listings.find(l => l.id === id)?.title ?? 'Removed listing';
  const { commissionTotal } = view.settings;
  const plan = planNow(view.user);
  const tier = tierNow(view.settings, view.user);
  const { name: planName, limit } = planOf(view.settings, view.user);
  const { owner } = view;
  const sixPaths = view.settings.commissionTotal - listerShare(view.settings, plan);
  const agentShare = owner ? 100 - sixPaths : listerShare(view.settings, plan);

  const items: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: LayoutGrid },
    { id: 'listings', label: 'My listings', icon: Building2 },
    { id: 'commission', label: owner ? 'Payouts' : 'Commission', icon: Coins },
    { id: 'plan', label: 'Plan and billing', icon: CreditCard },
    { id: 'leads', label: 'Enquiries', icon: MessageSquare, badge: newLeads },
    { id: 'verify', label: 'Verification', icon: ShieldCheck, badge: verificationProgress(view.user).total - verificationProgress(view.user).done },
  ];
  const [tab, setTab] = useTab(items);
  const [adding, setAdding] = useState(false);
  const [full, setFull] = useState(false);
  const addListing = () => (view.used >= limit ? setFull(true) : setAdding(true));
  const [openId, openListing, closeListing] = useListingParam();
  const opened = view.listings.find(l => l.id === openId);
  const occupant = opened && view.occupants.find(o => o.listingId === opened.id);

  const listingRows = (list: AgentView['listings']) => list.map(l => [
    <button key="t" onClick={() => openListing(l.id)} className="text-left font-medium hover:underline">{l.title}</button>,
    categoryOf(l.category).label,
    <span key="p" className="tabular">{money(l.price)}<span className="text-muted-foreground"> {categoryOf(l.category).unit}</span></span>,
    <StatusPill key="s" status={l.off ? 'Off' : l.status} />,
    <span key="c" className="tabular">{money(view.earned[l.id] ?? 0)}</span>,
  ]);
  const commissionRows = view.commissions.map(c => [shortDate(c.date), title(c.listingId), c.deal, <span key="v" className="tabular">{money(c.dealValue)}</span>, <span key="a" className="tabular font-semibold">{money(c.agentAmount)}</span>, <StatusPill key="s" status={c.status} />]);

  return (
    <Shell user={view.user} notices={view.notices} items={items} tab={tab} setTab={setTab}
      title={tab === 'overview' ? `Hello, ${view.user.name.split(' ')[0]}` : items.find(i => i.id === tab)!.label}
      subtitle="Agent / realtor"
      actions={<SmallButton onClick={addListing}><Plus className="size-3.5" />New listing</SmallButton>}>

      {tab === 'overview' && <>
        <VerifyBanner user={view.user} onOpen={() => setTab('verify')} />
        <WaitingPayments list={view.waiting} />
        {view.needsAccount && <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><strong>Add your bank details.</strong> {owner ? 'We cannot pay you without a bank account. Select your name in the menu to add it.' : 'Add your own account under your name in the menu. Then open each listing and add the property owner\'s account.'}</div>}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat tone="dark" icon={CheckCircle2} label={owner ? 'Paid to you' : 'Commission earned'} value={money(earned)} hint="Paid to your bank" />
          <Stat icon={Coins} label={owner ? 'We owe you' : 'Commission due'} value={money(due)} hint={owner ? 'We pay this next' : 'Deal closed, payout pending'} />
          <Stat icon={Clock} label="Pending" value={money(pending)} hint={owner ? 'Ready after your guests check in' : 'Due once buyers finish paying'} />
          <Stat icon={Building2} label="Properties listed" value={view.listings.length} hint={`${live.filter(l => l.status === 'Available').length} available · ${view.listings.length - live.length} awaiting approval`} />
        </div>
        <div className="grid gap-6 xl:grid-cols-[1fr_1.4fr]">
          <Panel title="How you earn">
            <div className="space-y-4 text-sm">
              <div className="flex items-center gap-4 rounded-xl bg-ink p-4 text-white">
                <BadgePercent className="size-8 text-gold-light" />
                <p><span className="text-2xl font-bold text-gold-light">{agentShare}%</span> of every deal on your listings goes to you. Six Paths keeps {sixPaths}%{owner ? '' : ` (total ${commissionTotal}%)`}.</p>
              </div>
              <p>{limit === Infinity ? <>You are on <strong>commission</strong></> : <>You are on the <strong>{planName}</strong> plan</>}{tier && <>, paid until <strong>{shortDate(view.user.subscription!.paidUntil)}</strong></>}. <button onClick={() => setTab('plan')} className="font-medium text-gold-dark hover:underline">See your plan</button></p>
              <Room used={view.used} limit={limit} />
              <CommissionBar earned={earned} due={due} pending={pending} />
              <p className="text-muted-foreground">{owner ? 'When a client pays, we keep our share and pay you the rest. Caution deposits stay with us until the client leaves.' : <>Commission is <strong>due</strong> when a lease or booking is paid, or when a buyer completes their payment plan. Six Paths pays due commission to your bank.</>}</p>
            </div>
          </Panel>
          <Panel title="Your listings" action={<button onClick={() => setTab('listings')} className="text-sm font-medium text-gold-dark hover:underline">See all</button>}>
            <Table head={['Property', 'Type', 'Price', 'Status', 'Earned']} rows={listingRows(view.listings.slice(0, 5))} empty="No listings yet." />
          </Panel>
        </div>
        <Panel title="Latest commission" action={<button onClick={() => setTab('commission')} className="text-sm font-medium text-gold-dark hover:underline">Full ledger</button>}>
          <Table head={['Date', 'Property', 'Deal', 'Deal value', 'Your share', 'Status']} rows={commissionRows.slice(0, 5)} empty="No commission yet." />
        </Panel>
      </>}

      {tab === 'listings' && (
        <Panel title="Properties listed under you" description={limit === Infinity ? 'List as many properties as you want. New listings go live after Six Paths approves them.' : `${view.used} of ${limit} active listing${limit === 1 ? '' : 's'} used in your ${planName} plan.`} action={<SmallButton onClick={addListing}><Plus className="size-3.5" />New listing</SmallButton>}>
          <Table head={['Property', 'Type', 'Price', 'Status', 'Earned']} rows={listingRows(view.listings)} empty="You have not listed anything yet." />
        </Panel>
      )}

      {tab === 'commission' && <>
        <div className="grid gap-4 sm:grid-cols-3">
          <Stat tone="dark" icon={CheckCircle2} label="Earned (paid)" value={money(earned)} />
          <Stat icon={Coins} label="Due to you" value={money(due)} />
          <Stat icon={Clock} label="Pending" value={money(pending)} />
        </div>
        <OwedList list={view.owed} owner={owner} />
        {!owner && <><Panel title="Commission ledger" description={`On your current plan, you receive ${agentShare}% of deal value. Six Paths keeps ${sixPaths}%.`}>
          <Table head={['Date', 'Property', 'Deal', 'Deal value', 'Your share', 'Status']} rows={commissionRows} empty="No commission yet." />
        </Panel>
        <Panel title="Payouts received">
          <Table head={['Date', 'Description', 'Reference', 'Amount']} empty="No payouts yet."
            rows={view.payments.filter(p => p.kind === 'commission-payout').map(p => [shortDate(p.date), p.label, <span key="r" className="font-mono text-xs">{p.reference}</span>, <span key="a" className="tabular font-medium">{money(p.amount)}</span>])} />
        </Panel>
        </>}
      </>}

      {tab === 'leads' && (
        <Panel title="Enquiries on your listings" description="Call back new enquiries quickly. Mark them so you know where each one stands.">
          <Table head={['Date', 'Name', 'Contact', 'Property', 'Message', 'Status']} empty="No enquiries yet."
            rows={view.leads.map(l => [shortDate(l.createdAt), l.name, <span key="c" className="text-xs">{l.phone}<br />{l.email}</span>, title(l.listingId), <span key="m" className="line-clamp-2 max-w-[220px] text-muted-foreground">{l.message || 'No message'}</span>,
              <select key="s" disabled={busy} value={l.status} onChange={e => run({ type: 'leadStatus', id: l.id, status: e.target.value as 'New' })} className="h-8 rounded-lg border border-input bg-card px-2 text-xs">{['New', 'Contacted', 'Closed'].map(s => <option key={s}>{s}</option>)}</select>])} />
        </Panel>
      )}

      <ListingForm open={adding} onClose={() => setAdding(false)} />
      <UpgradeDialog view={view} open={full} onClose={() => setFull(false)} onPlans={() => { setFull(false); setTab('plan'); }} onListings={() => { setFull(false); setTab('listings'); }} />
      <ListingSheet listing={opened} onClose={closeListing} facts={opened ? [
        ['Type', categoryOf(opened.category).label],
        ['Enquiries', `${view.leads.filter(x => x.listingId === opened.id && x.status === 'New').length} new, ${view.leads.filter(x => x.listingId === opened.id).length} in total`],
        [opened.category === 'house-sale' || opened.category === 'land' ? 'Buyer' : 'Tenant', occupant?.name ?? 'None yet'],
        ['Occupied until', occupant?.until ? shortDate(occupant.until) : 'Not set'],
        [owner ? 'Your payouts' : 'Your commission', money(view.earned[opened.id] ?? 0)],
        ['Listed', shortDate(opened.createdAt)],
      ] : []}>
        {opened && !owner && <div className="mt-5"><AccountPanel key={opened.id} payee={opened.payee} listing={opened} title="Property owner's bank account" text="We pay the owner here. Use the owner's own account, not yours." /></div>}
        {opened && opened.status !== 'Sold' && <PricePanel key={`${opened.id}-${opened.price}`} listing={opened} />}
        {opened && opened.status !== 'Sold' && <div className="mt-5 border-t border-border pt-4">
          <SmallButton variant={opened.off ? 'gold' : 'outline'} disabled={busy} onClick={() => run({ type: 'listingActive', id: opened.id, active: !!opened.off }, opened.off ? {} : { confirm: { title: 'Deactivate this listing?', text: `Clients can no longer see ${opened.title}. Current tenants and bookings stay as they are. You can activate it again later.`, button: 'Deactivate listing', danger: true } })}><Power className="size-3.5" />{opened.off ? 'Activate listing' : 'Deactivate listing'}</SmallButton>
          <p className="mt-2 text-xs text-muted-foreground">{opened.off ? 'This listing is off. Nobody can see it on the site.' : 'This hides the listing from the site. Current tenants and bookings stay as they are.'}{limit !== Infinity && ` It takes ${unitsOf(opened)} place${unitsOf(opened) === 1 ? '' : 's'} in your plan when it is active.`}</p>
        </div>}
      </ListingSheet>
      {tab === 'plan' && <><WaitingPayments list={view.waiting} /><PlanPanel view={view} /></>}
      {tab === 'verify' && <VerificationPanel user={view.user} />}
    </Shell>
  );
}

function CommissionBar({ earned, due, pending }: { earned: number; due: number; pending: number }) {
  const total = earned + due + pending || 1;
  const parts = [{ label: 'Earned', v: earned, c: 'bg-ink' }, { label: 'Due', v: due, c: 'gold-bg' }, { label: 'Pending', v: pending, c: 'bg-[#e8cf8f]' }];
  return (
    <div>
      <div className="flex h-3 overflow-hidden rounded-full bg-muted">{parts.map(p => <div key={p.label} className={p.c} style={{ width: `${(p.v / total) * 100}%` }} />)}</div>
      <div className="mt-2 flex flex-wrap gap-4 text-xs">{parts.map(p => <span key={p.label} className="inline-flex items-center gap-1.5"><span className={`size-2.5 rounded-full ${p.c}`} />{p.label} <span className="tabular text-muted-foreground">{money(p.v)}</span></span>)}</div>
    </div>
  );
}

export function ListingForm({ open, onClose, agents }: { open: boolean; onClose: () => void; agents?: { id: string; name: string }[] }) {
  const { run, busy } = useAction();
  const blank = { category: 'house-rent' as Category, title: '', address: '', area: '', city: 'Kaduna', price: 0, beds: 0, baths: 0, size: 0, description: '', amenities: '', extraFee: 0, deposit: 0, maxGuests: 0, rooms: 0, detail: '', agentId: '', photos: [] as string[] };
  const [f, setF] = useState(blank);
  const [uploading, setUploading] = useState(false);
  const set = (k: keyof typeof f, num = false) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: num ? Number(e.target.value) : e.target.value });
  const flow = categoryOf(f.category).flow;
  const homeLike = ['house-rent', 'house-sale', 'shortlet'].includes(f.category);
  return (
    <Modal open={open} onClose={onClose} title="New listing" description={agents ? 'Publish a listing directly or under an agent.' : 'Six Paths reviews new listings before they go live.'}>
      <form className="grid grid-cols-2 gap-3" onSubmit={async e => {
        e.preventDefault();
        const ok = await run({ type: 'createListing', listing: { ...f, rooms: flow === 'hotel' ? f.rooms : undefined, city: f.city as 'Kaduna', amenities: f.amenities.split(',').map(x => x.trim()).filter(Boolean), agentId: f.agentId || null } });
        if (ok) { setF(blank); onClose(); }
      }}>
        <div className="col-span-2"><p className={`${labelClass} mb-1`}>Photos</p><PhotoPicker value={f.photos} onChange={photos => setF(x => ({ ...x, photos }))} onBusy={setUploading} /></div>
        <label className={`${labelClass} col-span-2`}>Type<select className={fieldClass} value={f.category} onChange={set('category')}>{categories.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
        <label className={`${labelClass} col-span-2`}>Title<input required className={fieldClass} value={f.title} onChange={set('title')} placeholder="e.g. 3-bedroom flat, Barnawa" /></label>
        <label className={`${labelClass} col-span-2`}>Address<input required className={fieldClass} value={f.address} onChange={set('address')} /></label>
        <label className={labelClass}>Area<input required className={fieldClass} value={f.area} onChange={set('area')} /></label>
        <label className={labelClass}>City<select className={fieldClass} value={f.city} onChange={set('city')}>{['Kaduna', 'Abuja', 'Lagos', 'Kano'].map(c => <option key={c}>{c}</option>)}</select></label>
        <label className={labelClass}>Price (₦) {categoryOf(f.category).unit}<input required type="number" min={1} className={fieldClass} value={f.price || ''} onChange={set('price', true)} /></label>
        <label className={labelClass}>{f.category === 'land' ? 'Plot size (m²)' : 'Floor area (m²)'}<input type="number" min={0} className={fieldClass} value={f.size || ''} onChange={set('size', true)} /></label>
        {homeLike && <>
          <label className={labelClass}>Bedrooms<input type="number" min={0} className={fieldClass} value={f.beds || ''} onChange={set('beds', true)} /></label>
          <label className={labelClass}>Bathrooms<input type="number" min={0} className={fieldClass} value={f.baths || ''} onChange={set('baths', true)} /></label>
        </>}
        {(flow === 'rent' || flow === 'shortlet') && <>
          <label className={labelClass}>{flow === 'rent' ? 'Service charge / year' : 'Cleaning fee'} (₦)<input type="number" min={0} className={fieldClass} value={f.extraFee || ''} onChange={set('extraFee', true)} /></label>
          <label className={labelClass}>Caution deposit (₦)<input type="number" min={0} className={fieldClass} value={f.deposit || ''} onChange={set('deposit', true)} /></label>
        </>}
        {(flow === 'shortlet' || flow === 'hotel') && <label className={labelClass}>Max guests<input type="number" min={1} className={fieldClass} value={f.maxGuests || ''} onChange={set('maxGuests', true)} /></label>}
        {flow === 'hotel' && <label className={labelClass}>Rooms of this type<input required type="number" min={1} max={500} className={fieldClass} value={f.rooms || ''} onChange={set('rooms', true)} /></label>}
        {(f.category === 'land' || flow === 'hotel') && <label className={labelClass}>{f.category === 'land' ? 'Title document' : 'Room type'}<input className={fieldClass} value={f.detail} onChange={set('detail')} placeholder={f.category === 'land' ? 'e.g. C of O' : 'e.g. Deluxe king'} /></label>}
        <label className={`${labelClass} col-span-2`}>Features (comma separated)<input className={fieldClass} value={f.amenities} onChange={set('amenities')} placeholder="Borehole, Prepaid meter, Parking" /></label>
        <label className={`${labelClass} col-span-2`}>Description<textarea rows={3} className={`${fieldClass} h-auto py-2`} value={f.description} onChange={set('description')} /></label>
        {agents && <label className={`${labelClass} col-span-2`}>Listed by<select className={fieldClass} value={f.agentId} onChange={set('agentId')}><option value="">Six Paths (direct)</option>{agents.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>}
        <div className="col-span-2"><SmallButton disabled={busy || uploading}>{agents ? 'Publish listing' : 'Submit for approval'}</SmallButton></div>
      </form>
    </Modal>
  );
}
