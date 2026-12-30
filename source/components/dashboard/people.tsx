'use client';
import { useCallback, useEffect, useState } from 'react';
import { BadgeCheck, CircleDashed, Search } from 'lucide-react';
import { Modal, Panel, SmallButton, Table, fieldClass } from './ui';
import { SuspendDialog } from './suspend';
import { CheckPill } from './verify';
import { Avatar } from '@/components/site/avatar';
import { StatusPill } from '@/components/site/listing-card';
import { money, shortDate } from '@/lib/catalog';
import { postJson, useAction } from '@/lib/client';
import type { PeoplePage, PeopleQuery, Person } from '@/lib/people';
import { checkDefs } from '@/lib/verification';

const roleName = (p: Person) => p.role === 'tenant' ? 'Client' : p.role === 'repairer' ? `Repairer${p.trade ? `, ${p.trade.toLowerCase()}` : ''}` : p.lister === 'owner' ? 'Property owner' : 'Agent';

function Verified({ p }: { p: Person }) {
  const full = p.done === p.checks.length;
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${full ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'}`}>{full ? <BadgeCheck className="size-3.5" /> : <CircleDashed className="size-3.5" />}{full ? 'Fully verified' : `${p.done} of ${p.checks.length} checks`}</span>;
}

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const effectsOf = (p: Person) => [
  p.open.listings > 0 && `${count(p.open.listings, 'live listing')} will be hidden from the site.`,
  p.open.leases > 0 && `They have ${count(p.open.leases, 'active lease')}. The lease continues, but they cannot pay rent online.`,
  p.open.jobs > 0 && `They have ${count(p.open.jobs, 'open repair job')}. Give the work to somebody else.`,
  p.open.wallet > 0 && `Their wallet holds ${money(p.open.wallet)}. They cannot use it while suspended.`,
].filter(Boolean) as string[];

export function PeoplePanel() {
  const { run, busy } = useAction();
  const [f, setF] = useState<PeopleQuery>({ q: '', role: 'all', status: 'all', verified: 'all', page: 1 });
  const [data, setData] = useState<PeoplePage | null>(null);
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [suspending, setSuspending] = useState<Person | null>(null);
  const person = data?.rows.find(p => p.id === openId);

  const load = useCallback((q: PeopleQuery, still: () => boolean = () => true) => postJson<PeoplePage>('/api/people', q)
    .then(r => { if (still()) { setData(r); setError(''); } }, e => { if (still()) setError(e instanceof Error ? e.message : 'We could not load the list.'); }), []);
  // Waits until the admin stops typing. An old reply never replaces a newer one.
  useEffect(() => {
    let current = true;
    const t = setTimeout(() => load(f, () => current), 250);
    return () => { current = false; clearTimeout(t); };
  }, [f, load]);

  const pick = (k: 'role' | 'status' | 'verified', name: string, options: [string, string][]) => (
    <select aria-label={name} className={fieldClass.replace('mt-1 h-10 w-full', 'h-10')} value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value, page: 1 } as PeopleQuery)}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
  );

  return (
    <Panel title="People" description={data ? count(data.total, 'account') : 'Loading'}>
      <div className="mb-10 flex flex-wrap items-center gap-2">
        <label className="relative min-w-52 flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><input type="search" aria-label="Search people" placeholder="Name, email or phone" className={`${fieldClass} mt-0 pl-9`} value={f.q} onChange={e => setF({ ...f, q: e.target.value, page: 1 })} /></label>
        {pick('role', 'Role', [['all', 'All roles'], ['tenant', 'Clients'], ['agent', 'Agents'], ['owner', 'Property owners'], ['repairer', 'Repairers']])}
        {pick('verified', 'Verification', [['all', 'Any verification'], ['yes', 'Fully verified'], ['no', 'Not fully verified']])}
        {pick('status', 'Status', [['all', 'Any status'], ['Active', 'Active'], ['Pending', 'Waiting for approval'], ['Suspended', 'Suspended']])}
      </div>
      {error && <p role="alert" className="mb-10 text-sm text-error">{error}</p>}
      {data && <Table head={['Name', 'Role', 'Verification', 'Status', 'Joined']} empty="Nobody matches this search."
        rows={data.rows.map(p => [
          <button key="n" onClick={() => setOpenId(p.id)} className="flex items-center gap-3 text-left"><Avatar name={p.name} photo={p.photo} size={32} /><span className="min-w-0"><span className="block font-medium hover:underline">{p.name}</span><span className="block text-xs text-muted-foreground">{p.email}</span></span></button>,
          roleName(p), <Verified key="v" p={p} />, <StatusPill key="s" status={p.status} />, shortDate(p.createdAt),
        ])} />}
      {data && data.pages > 1 && (
        <div className="mt-10 flex items-center justify-between gap-3 text-sm">
          <SmallButton variant="outline" disabled={data.page <= 1} onClick={() => setF({ ...f, page: data.page - 1 })}>Previous</SmallButton>
          <span className="tabular text-muted-foreground">Page {data.page.toLocaleString('en-NG')} of {data.pages.toLocaleString('en-NG')}</span>
          <SmallButton variant="outline" disabled={data.page >= data.pages} onClick={() => setF({ ...f, page: data.page + 1 })}>Next</SmallButton>
        </div>
      )}

      {person && !suspending && (
        <Modal open onClose={() => setOpenId(null)} title={person.name} description={`${roleName(person)}, joined ${shortDate(person.createdAt)}`}>
          <div className="flex flex-wrap items-center gap-3"><Avatar name={person.name} photo={person.photo} size={56} /><Verified p={person} /><StatusPill status={person.status} /></div>
          {person.suspension && <div className="rounded-xl border border-error-line bg-error-soft p-4 text-sm text-error"><p className="font-semibold">Suspended: {person.suspension.reason}</p><p className="mt-1">{person.suspension.note}</p><p className="mt-1 text-xs">By {person.suspension.by}, {shortDate(person.suspension.at)}</p></div>}
          <dl className="grid gap-3 border-t border-border pt-4 text-sm sm:grid-cols-2">
            {([['Email', person.email], ['Phone', person.phone || 'Not set'], ...(person.role === 'agent' ? [[person.status === 'Suspended' ? 'Hidden listings' : 'Live listings', person.open.listings], ['Plan', person.monthlyUntil ? `Monthly until ${shortDate(person.monthlyUntil)}` : 'Percentage']] : []), ...(person.role === 'tenant' ? [['Active leases', person.open.leases], ['Wallet', money(person.open.wallet)]] : []), ...(person.role === 'repairer' ? [['Open jobs', person.open.jobs]] : [])] as [string, string | number][]).map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-muted-foreground">{k}</dt><dd className="break-words font-medium">{v}</dd></div>)}
          </dl>
          <div className="border-t border-border pt-4">
            <h3 className="text-sm font-semibold">Verification</h3>
            <ul className="mt-2 space-y-2 text-sm">{person.checks.map(c => <li key={c.id} className="flex items-center justify-between gap-3"><span>{checkDefs[c.id].label}</span><CheckPill status={c.status} /></li>)}</ul>
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
            {person.status !== 'Active' && <SmallButton disabled={busy} onClick={async () => { if (await run({ type: 'userStatus', id: person.id, status: 'Active' })) { setOpenId(null); load(f); } }}>{person.status === 'Pending' ? 'Approve account' : 'Reactivate account'}</SmallButton>}
            {person.status !== 'Suspended' && <SmallButton variant="outline" onClick={() => setSuspending(person)}>Suspend account</SmallButton>}
            {person.status === 'Pending' && person.done < person.checks.length && <p className="basis-full text-xs text-muted-foreground">Not fully verified yet. Check their documents before you approve.</p>}
          </div>
        </Modal>
      )}
      {suspending && <SuspendDialog person={suspending} effects={effectsOf(suspending)} onClose={() => setSuspending(null)} onDone={() => { setOpenId(null); load(f); }} />}
    </Panel>
  );
}
