import { publicUser } from './auth';
import { read, tally, type Group } from './db';
import { planNow, tierNow } from './plans';
import type { CheckId, CheckStatus, Role, User } from './types';
import { checkStatus, requiredChecks, verificationProgress } from './verification';

/** The list of accounts for admins. The server searches and sends one page at a time, so a long list does not slow the browser. */
export type PeopleQuery = { q: string; role: 'all' | 'tenant' | 'agent' | 'owner' | 'repairer'; status: 'all' | User['status']; verified: 'all' | 'yes' | 'no'; page: number };

export type Person = {
  id: string; name: string; email: string; phone: string; role: Role; lister?: User['lister']; trade?: string; photo?: string;
  status: User['status']; createdAt: string; suspension?: User['suspension']; monthlyUntil: string | null; tier: string | null;
  /** Status only. The documents themselves are under Verification. */
  checks: { id: CheckId; status: CheckStatus }[]; done: number;
  /** What a suspension would affect. */
  open: { listings: number; leases: number; jobs: number; wallet: number };
};
/** The conditions for a search. Used by lib/admin-lists.ts. */
export function peopleWhere(f: { q: string; role: PeopleQuery['role']; status: PeopleQuery['status']; verified: PeopleQuery['verified'] }) {
  const q = f.q.trim().toLowerCase();
  // 0803 and +234803 are the same number.
  const phone = /^[\d\s()+-]+$/.test(q) ? q.replace(/\D/g, '').replace(/^(234|0)/, '') : '';
  return {
    role: f.role === 'all' ? { not: 'admin' } : f.role === 'owner' ? 'agent' : f.role, lister: f.role === 'owner' ? 'owner' : f.role === 'agent' ? 'agent' : undefined,
    status: f.status === 'all' ? undefined : f.status, verified: f.verified === 'all' ? undefined : Number(f.verified === 'yes'), words: q ? { has: phone || q } : undefined,
  };
}

/** Adds what a suspension would affect to one page of accounts. */
export async function toPeople(users: User[]): Promise<Person[]> {
  const ids = users.map(u => u.id);
  const [listings, leases, jobs] = await read(
    tally('listings', { agent_id: ids, status: 'Available' }, ['agent_id']), tally('leases', { tenant_id: ids, status: 'Active' }, ['tenant_id']),
    tally('repairs', { repairer_id: ids, status: ['Assigned', 'Accepted', 'In progress'] }, ['repairer_id']));
  const of = (g: Group[], id: string) => g.find(x => x.by[0] === id)?.n ?? 0;
  return users.map(u => {
    const p = publicUser(u);
    return {
      id: p.id, name: p.name, email: p.email, phone: p.phone, role: p.role, lister: p.lister, trade: p.trade, photo: p.photo, status: p.status, createdAt: p.createdAt, suspension: p.suspension,
      monthlyUntil: planNow(u) === 'monthly' ? u.subscription!.paidUntil : null, tier: tierNow({}, u)?.name ?? null,
      checks: requiredChecks(u).map(id => ({ id, status: checkStatus(u.verification, id) })), done: verificationProgress(u).done,
      open: { listings: of(listings, u.id), leases: of(leases, u.id), jobs: of(jobs, u.id), wallet: u.wallet },
    };
  });
}
