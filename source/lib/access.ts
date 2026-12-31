import type { Action } from './actions';
import type { Store, User } from './types';

/**
 * Admin access. A super admin can do everything, and is the only one who can change settings and manage the team.
 * A sub-admin has a list of areas, and can use only those.
 */
export const areas = [
  { id: 'listings', label: 'Listings and enquiries', hint: 'Add and approve listings, and see enquiries.' },
  { id: 'repairs', label: 'Repairs', hint: 'Assign repairers and confirm finished work.' },
  { id: 'payouts', label: 'Payments and payouts', hint: 'See payments and record payouts.' },
  { id: 'people', label: 'People', hint: 'Approve and suspend accounts.' },
  { id: 'verification', label: 'Verification', hint: 'Check IDs and documents.' },
] as const;
export type Area = (typeof areas)[number]['id'];
export const areaIds = areas.map(a => a.id) as [Area, ...Area[]];

type Admin = Pick<User, 'role' | 'access'>;
export const isSuper = (u: Admin) => u.role === 'admin' && !u.access;
export const canOpen = (u: Admin, area: Area) => u.role === 'admin' && (!u.access || u.access.includes(area));

/** The area that each admin action belongs to. An action that is not here is for the super admin only. */
const actionArea: Partial<Record<Action['type'], Area | 'any'>> = {
  readNotices: 'any', profilePhoto: 'any', lead: 'any',
  createListing: 'listings', listingStatus: 'listings', listingPhotos: 'listings', listingActive: 'listings', listingPrice: 'listings', leadStatus: 'listings',
  reportRepair: 'repairs', assignRepair: 'repairs', confirmRepair: 'repairs',
  payRepair: 'payouts', confirmReceipt: 'payouts', rejectReceipt: 'payouts', payOwner: 'payouts', returnDeposit: 'payouts', ownerAccount: 'listings', payCommission: 'payouts', userStatus: 'people', suspendUser: 'people', reviewCheck: 'verification',
};
export function adminMay(u: Admin, type: Action['type']) {
  const area = actionArea[type];
  return isSuper(u) || area === 'any' || (!!area && canOpen(u, area));
}

/** Why an account can be suspended. The person sees the reason. */
export const suspendReasons = ['False or unclear documents', 'Report of fraud', 'Payment problem', 'Abuse or threats', 'Broke the terms', 'Other'] as const;

/** The admins who should hear about something in this area. */
export const adminsFor = (s: Store, area: Area) => s.users.filter(u => canOpen(u, area));
