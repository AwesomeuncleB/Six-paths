import type { CheckId, PublicUser, User, Verification } from './types';

/**
 * Who has to prove what before they can use Six Paths fully.
 * - Clients (tenants and buyers): email, phone and ID before they rent or buy.
 * - Repairers: plus an address before they are given jobs.
 * - Agents: plus agency details and written authority before their listings go live.
 * - Owners listing their own property: plus proof of ownership instead of agency details.
 */
export type CheckDef = {
  id: CheckId;
  label: string;
  hint: string;
  /** code: a one-time code we send. document: details and a file an admin reviews. */
  kind: 'code' | 'document';
  /** What to ask for in the details box. */
  field?: string;
};

export const checkDefs: Record<CheckId, CheckDef> = {
  email: { id: 'email', label: 'Email verification', hint: 'We send a 6-digit code to your email.', kind: 'code' },
  phone: { id: 'phone', label: 'Phone number verification', hint: 'We send a 6-digit code by SMS.', kind: 'code' },
  id: { id: 'id', label: 'Valid government-issued ID', hint: 'NIN slip, international passport, driver’s licence or voter’s card.', kind: 'document', field: 'ID type and number' },
  address: { id: 'address', label: 'Residential or business address', hint: 'Your address, with a utility bill or tenancy letter from the last 3 months.', kind: 'document', field: 'Full address' },
  company: { id: 'company', label: 'Agency or company details', hint: 'Registered name and CAC number. Independent agents can enter their own name.', kind: 'document', field: 'Company name and CAC number' },
  authority: { id: 'authority', label: 'Written authority to market the property', hint: 'A signed letter from the owner allowing you to market their property.', kind: 'document', field: 'Owner’s name and property address' },
  ownership: { id: 'ownership', label: 'Proof of ownership', hint: 'C of O, deed of assignment, governor’s consent or survey plan.', kind: 'document', field: 'Document type and property address' },
};

type Who = Pick<User, 'role' | 'lister'>;

export function requiredChecks(u: Who): CheckId[] {
  if (u.role === 'tenant') return ['email', 'phone', 'id'];
  if (u.role === 'repairer') return ['email', 'phone', 'id', 'address'];
  if (u.role === 'agent') return u.lister === 'owner' ? ['email', 'phone', 'id', 'address', 'ownership'] : ['email', 'phone', 'id', 'address', 'company', 'authority'];
  return [];
}

export const checkStatus = (v: Verification | undefined, id: CheckId) => v?.[id]?.status ?? 'Not started';

export function verificationProgress(u: Who & { verification?: Verification }) {
  const ids = requiredChecks(u);
  const done = ids.filter(id => checkStatus(u.verification, id) === 'Verified').length;
  return { ids, done, total: ids.length, complete: done === ids.length };
}

export const isVerified = (u: Who & { verification?: Verification }) => verificationProgress(u).complete;

/** What being unverified blocks, in words for the user. */
export const verifyReason = (u: Pick<PublicUser, 'role'>) =>
  ({ tenant: 'rent or buy a property', agent: 'have your listings go live', repairer: 'be given repair jobs', admin: '' })[u.role];
