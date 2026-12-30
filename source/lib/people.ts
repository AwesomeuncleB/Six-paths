import { publicUser } from './auth';
import { planNow } from './plans';
import type { CheckId, CheckStatus, Role, Store, User } from './types';
import { checkStatus, requiredChecks, verificationProgress } from './verification';

/** The list of accounts for admins. The server searches and sends one page at a time, so a long list does not slow the browser. */
export const PAGE = 25;
export type PeopleQuery = { q: string; role: 'all' | 'tenant' | 'agent' | 'owner' | 'repairer'; status: 'all' | User['status']; verified: 'all' | 'yes' | 'no'; page: number };

export type Person = {
  id: string; name: string; email: string; phone: string; role: Role; lister?: User['lister']; trade?: string; photo?: string;
  status: User['status']; createdAt: string; suspension?: User['suspension']; monthlyUntil: string | null;
  /** Status only. The documents themselves are under Verification. */
  checks: { id: CheckId; status: CheckStatus }[]; done: number;
  /** What a suspension would affect. */
  open: { listings: number; leases: number; jobs: number; wallet: number };
};
export type PeoplePage = { rows: Person[]; total: number; page: number; pages: number };

function toPerson(s: Store, u: User): Person {
  const p = publicUser(u);
  return {
    id: p.id, name: p.name, email: p.email, phone: p.phone, role: p.role, lister: p.lister, trade: p.trade, photo: p.photo, status: p.status, createdAt: p.createdAt, suspension: p.suspension,
    monthlyUntil: planNow(u) === 'monthly' ? u.subscription!.paidUntil : null,
    checks: requiredChecks(u).map(id => ({ id, status: checkStatus(u.verification, id) })), done: verificationProgress(u).done,
    open: {
      listings: s.listings.filter(l => l.agentId === u.id && l.status === 'Available').length,
      leases: s.leases.filter(l => l.tenantId === u.id && l.status === 'Active').length,
      jobs: s.repairs.filter(r => r.repairerId === u.id && ['Assigned', 'Accepted', 'In progress'].includes(r.status)).length,
      wallet: u.wallet,
    },
  };
}

export function findPeople(s: Store, f: PeopleQuery): PeoplePage {
  const q = f.q.trim().toLowerCase();
  // 0803 and +234803 are the same number.
  const digits = q.replace(/\D/g, '').replace(/^(234|0)/, '');
  const found = s.users.filter(u =>
    u.role !== 'admin' &&
    (f.role === 'all' || (f.role === 'owner' ? u.lister === 'owner' : f.role === 'agent' ? u.role === 'agent' && u.lister !== 'owner' : u.role === f.role)) &&
    (f.status === 'all' || u.status === f.status) &&
    (f.verified === 'all' || verificationProgress(u).complete === (f.verified === 'yes')) &&
    (!q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || (digits.length >= 4 && u.phone.replace(/\D/g, '').includes(digits))));
  found.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const pages = Math.max(1, Math.ceil(found.length / PAGE));
  const page = Math.min(f.page, pages);
  return { rows: found.slice((page - 1) * PAGE, page * PAGE).map(u => toPerson(s, u)), total: found.length, page, pages };
}
