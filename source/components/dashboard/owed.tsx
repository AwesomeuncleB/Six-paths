'use client';
import { useState } from 'react';
import { TriangleAlert } from 'lucide-react';
import { PagedPanel } from './paged';
import { Modal, Panel, SmallButton, Table, fieldClass, labelClass } from './ui';
import { StatusPill } from '@/components/site/listing-card';
import type { Account } from '@/lib/admin-lists';
import { money, shortDate } from '@/lib/catalog';
import { useAction } from '@/lib/client';
import { isNewAccount } from '@/lib/owed';
import type { AdminView } from '@/lib/views';
import type { Owed } from '@/lib/types';

/** The account to send money to, for a table or a window. */
export function AccountCell({ to }: { to?: Account }) {
  if (!to) return <span className="text-xs text-red-700">No bank account yet</span>;
  return <span className="text-xs"><span className="block font-medium">{to.name}</span>{to.bank}, <span className="tabular select-all">{to.number}</span>{isNewAccount(to) && <span className="mt-0.5 flex items-center gap-1 text-amber-800"><TriangleAlert className="size-3" />Changed {shortDate(to.changedAt)}</span>}</span>;
}

/** What must stay in the bank account, because it belongs to other people. */
function Holding({ h }: { h: NonNullable<AdminView['holding']> }) {
  const rows: [string, number][] = [['Owners, to pay now', h.owners], ['Owners, to pay later', h.later], ['Caution deposits', h.deposits], ['Agents\' commission', h.agents]];
  return (
    <Panel title="Money that is not yours" description="Keep at least this much in the bank account. It belongs to owners, clients and agents.">
      <p className="tabular text-3xl font-semibold">{money(rows.reduce((t, [, n]) => t + n, 0))}</p>
      <dl className="mt-4 grid grid-cols-2 gap-4 text-sm lg:grid-cols-4">{rows.map(([k, n]) => <div key={k}><dt className="text-muted-foreground">{k}</dt><dd className="tabular font-semibold">{money(n)}</dd></div>)}</dl>
    </Panel>
  );
}

const head = ['Date', 'For', 'Client paid', 'Commission', 'Owner gets'];
const cells = (o: Owed) => [shortDate(o.date), <span key="l" className="font-medium">{o.label}</span>, <span key="p" className="tabular">{money(o.paid)}</span>, <span key="c" className="tabular">{money(o.commission)}</span>, <span key="a" className="tabular font-semibold">{money(o.amount)}</span>];

export function OwnerPayouts({ holding }: { holding: AdminView['holding'] }) {
  const { run, busy } = useAction();
  const [deposit, setDeposit] = useState<{ o: Owed; client: string; to?: Account } | null>(null);
  return (
    <>
      {holding && <Holding h={holding} />}
      <PagedPanel kind="ownersDue" title="Owners to pay" description="Send the money from your bank first. Then record it here." head={[...head, 'Pay into', '']} empty="No owner is waiting for money."
        row={(o, p) => { const to = p.accounts[o.id]; return [...cells(o), <AccountCell key="t" to={to} />,
          to ? <SmallButton key="b" disabled={busy} onClick={() => run({ type: 'payOwner', id: o.id }, { confirm: { title: `Did you send ${money(o.amount)}?`, text: `To: ${to.name}\n${to.bank}, ${to.number}\nFor: ${o.label}\n${isNewAccount(to) ? `\nThis account is new. It changed on ${shortDate(to.changedAt)}. Call the owner before you pay.\n` : ''}${['house-sale', 'land'].includes(p.places[o.listingId]?.category) ? '\nThis is a sale. Pay only when the papers are in order.\n' : ''}\nThe site does not send the money. You cannot undo this.`, button: 'Yes, I sent it', danger: isNewAccount(to) } })}>Pay out</SmallButton>
            : <span key="b" className="text-xs text-muted-foreground">Ask {p.people[o.listerId ?? ''] ?? 'the owner'} to add it</span>]; }} />
      <PagedPanel kind="ownersLater" hideEmpty title="Owners to pay later" description="Money for a stay is ready one day after check-in." head={[...head, 'Ready on']} empty="" row={o => [...cells(o), shortDate(o.ready)]} />
      <PagedPanel kind="deposits" hideEmpty title="Caution deposits that you keep" description="Return a deposit when the client leaves the property in good condition." head={['Client', 'For', 'Deposit', 'Ends on', 'Pay into', '']} empty=""
        row={(o, p) => [<span key="n" className="font-medium">{p.people[o.userId] ?? 'Unknown'}</span>, o.label, <span key="a" className="tabular font-semibold">{money(o.amount)}</span>, shortDate(o.ready), <AccountCell key="t" to={p.accounts[o.id]} />,
          <SmallButton key="b" variant="outline" onClick={() => setDeposit({ o, client: p.people[o.userId] ?? 'the client', to: p.accounts[o.id] })}>Return</SmallButton>]} />
      <PagedPanel kind="ownersPaid" hideEmpty title="Owners paid" head={['Paid on', 'For', 'Amount', 'Paid into']} empty="" row={o => [o.paidAt ? shortDate(o.paidAt) : '', o.label, <span key="a" className="tabular font-medium">{money(o.amount)}</span>, o.paidTo ?? '']} />
      {deposit && <ReturnDeposit key={deposit.o.id} {...deposit} onClose={() => setDeposit(null)} />}
    </>
  );
}

function ReturnDeposit({ o, client, to, onClose }: { o: Owed; client: string; to?: Account; onClose: () => void }) {
  const { run, busy } = useAction();
  const [back, setBack] = useState(String(o.amount));
  const [reason, setReason] = useState('');
  const amount = Number(back) || 0, kept = o.amount - amount, early = o.ready > new Date().toISOString();
  return (
    <Modal open onClose={onClose} title={`Return ${client}'s deposit`} description={`${money(o.amount)}. ${o.label}.`}>
      {early && <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Their lease or stay runs until {shortDate(o.ready)}. Return the deposit now only if they already left.</p>}
      <p className="text-sm"><span className="mb-1 block text-muted-foreground">Pay into</span><AccountCell to={to} />{!to && <span className="mt-1 block text-xs text-muted-foreground">They can add it under their name in the dashboard. You can also ask them for it.</span>}</p>
      <form className="space-y-3" onSubmit={async e => {
        e.preventDefault();
        if (await run({ type: 'returnDeposit', id: o.id, back: amount, reason: reason || undefined }, { confirm: { title: amount ? `Did you send ${money(amount)} to ${client}?` : 'Keep the whole deposit?', text: `${kept ? `${money(kept)} then goes to the owner. ${client} sees this reason: ${reason}\n\n` : ''}The site does not send the money. You cannot undo this.`, button: amount ? 'Yes, I sent it' : 'Yes, keep it', danger: kept > 0 } })) onClose();
      }}>
        <label className={labelClass}>Amount to return (₦)<input required type="number" min={0} max={o.amount} step={1} className={`${fieldClass} tabular`} value={back} onChange={e => setBack(e.target.value)} /></label>
        {kept > 0 && <label className={labelClass}>Why do you keep {money(kept)}? (the client sees this)<input required minLength={5} maxLength={300} placeholder="e.g. Repair of a broken window" className={fieldClass} value={reason} onChange={e => setReason(e.target.value)} /></label>}
        <SmallButton disabled={busy || kept < 0}>Return deposit</SmallButton>
      </form>
    </Modal>
  );
}

/** What owners get from the lister's properties. Agents see it too, so that they can answer the owner. */
export function OwedList({ list, owner }: { list: Owed[]; owner: boolean }) {
  const now = new Date().toISOString();
  return (
    <Panel title={owner ? 'Your payouts' : 'Payouts to property owners'} description={owner ? 'What you get from each payment by a client.' : 'What we pay the owners of your listings.'}>
      <Table head={[...head, 'Status']} empty="No client has paid yet."
        rows={list.filter(o => o.amount > 0).map(o => [...cells(o), <span key="s"><StatusPill status={o.status === 'Paid' ? 'Paid' : 'Due'} /><span className="mt-0.5 block text-xs text-muted-foreground">{o.status === 'Paid' ? `${o.paidAt ? shortDate(o.paidAt) : ''} ${o.paidTo ?? ''}` : o.ready > now ? `We pay from ${shortDate(o.ready)}` : 'We pay this next'}</span></span>])} />
    </Panel>
  );
}
