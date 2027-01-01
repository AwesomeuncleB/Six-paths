import type { Area } from './access';
import type { Action } from './actions';
import type { TierId } from './plans';

export type Role = 'tenant' | 'agent' | 'repairer' | 'admin';

export type Category = 'house-sale' | 'house-rent' | 'shortlet' | 'hotel' | 'shop' | 'office' | 'land';

/** How a listing is paid for. Each category maps to exactly one flow. */
export type PayFlow = 'rent' | 'shortlet' | 'hotel' | 'sale';

export type ListingStatus = 'Available' | 'Occupied' | 'Reserved' | 'Sold' | 'Pending approval' | 'Under maintenance';

export type Listing = {
  id: string;
  category: Category;
  title: string;
  address: string;
  area: string;
  city: string;
  /** Total price (sale/land), per year (rentals) or per night (shortlet/hotel). */
  price: number;
  beds: number;
  baths: number;
  /** Floor area in m², or plot area for land. */
  size: number;
  image: string;
  /** The property owner's bank account, when somebody else listed the property. */
  payee?: Payee;
  /** True while the person who listed it is suspended. */
  hidden?: boolean;
  /** True when the lister turned it off. It does not show on the site and takes no place in a plan. */
  off?: boolean;
  /** True when it was turned off because a paid plan ended. It comes back when the lister pays for a plan. */
  paused?: boolean;
  /** Prices from before, newest first. Never sent to visitors. */
  priceLog?: { price: number; extraFee: number; deposit: number; at: string; by: string }[];
  /** Payments that we are checking. They keep the place for the payer. Stays have dates. */
  holds?: { ref: string; userId: string; from?: string; to?: string; rooms?: number }[];
  /** When the listing went back on the market. Not set means it did not change since it was added. */
  changedAt?: string;
  /** IDs of uploaded photos, main photo first. */
  photos?: string[];
  amenities: string[];
  description: string;
  status: ListingStatus;
  /** null when Six Paths handles the listing directly. */
  agentId: string | null;
  featured: boolean;
  /** Rentals: yearly service charge. Shortlets: cleaning fee per stay. */
  extraFee: number;
  /** Rentals/shortlets: refundable caution deposit. */
  deposit: number;
  maxGuests: number;
  /** Hotels: how many rooms of this type can be booked for the same night. Not set means 1. */
  rooms?: number;
  /** Hotels: room type. Land: title document. */
  detail: string;
  createdAt: string;
};

export type User = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  status: 'Active' | 'Pending' | 'Suspended';
  passwordHash: string;
  salt: string;
  wallet: number;
  /** Agents only: an agent marketing for owners, or an owner listing their own property. */
  lister?: 'agent' | 'owner';
  verification?: Verification;
  /** Agents and owners only: set once they have paid for a month. See lib/plans.ts. */
  subscription?: { paidUntil: string; tier?: TierId | 'enterprise'; price?: number; /** Enterprise only. */ limit?: number; reminded?: boolean; lapseNoted?: boolean };
  /** Repairers only. */
  trade?: string;
  rating?: number;
  createdAt: string;
  /** Set while the account is suspended. `by` is the admin's name. */
  suspension?: { reason: string; note: string; by: string; at: string };
  /** Admins only: the areas a sub-admin can use. Not set means super admin. */
  access?: Area[];
  /** Where we pay this person. */
  payee?: Payee;
  /** ID of the uploaded profile photo. */
  photo?: string;
  /** Sign-in protection. Never sent to the browser. */
  security?: {
    /** Wrong passwords in a row, and when sign-in opens again after too many. */
    fails?: number;
    lockedUntil?: string;
    /** Password reset code. `tries` counts wrong codes until `triesUntil`, across new codes too. */
    resetHash?: string;
    resetExpires?: string;
    resetTries?: number;
    resetTriesUntil?: string;
    /** Sessions started before this time (ms) are signed out. Set when the password changes. */
    sessionsFrom?: number;
    /** Signed-out sessions, named by their expiry time (ms). Dropped once they expire. */
    ended?: number[];
    /** Admin sign-in code. Works like the reset code above. */
    loginHash?: string;
    loginExpires?: string;
    loginTries?: number;
    loginTriesUntil?: string;
  };
};

export type CheckId = 'email' | 'phone' | 'id' | 'address' | 'company' | 'authority' | 'ownership';
export type CheckStatus = 'Not started' | 'Code sent' | 'Submitted' | 'Verified' | 'Rejected';
export type Check = {
  status: CheckStatus;
  /** What the user entered, e.g. "NIN 1234 5678 901". */
  details?: string;
  /** Name of the uploaded file. */
  file?: string;
  /** Admin's reason when rejected. */
  note?: string;
  updatedAt: string;
  /** One-time code hash and expiry. Never sent to the browser. */
  codeHash?: string;
  codeExpires?: string;
  /** Wrong code entries since the last code was sent. */
  attempts?: number;
};
export type Verification = Partial<Record<CheckId, Check>>;

export type PublicUser = Omit<User, 'passwordHash' | 'salt' | 'security'>;

export type PaymentMethod = 'card' | 'transfer' | 'ussd' | 'wallet';

export type PaymentKind = 'rent' | 'shortlet' | 'hotel' | 'sale' | 'installment' | 'bill' | 'wallet-topup' | 'commission-payout' | 'repair-payout' | 'subscription' | 'owner-payout' | 'deposit-return';

export type Payment = {
  id: string;
  reference: string;
  userId: string;
  listingId: string | null;
  /** The type of the listing, for totals. */
  category?: Category;
  kind: PaymentKind;
  label: string;
  amount: number;
  method: PaymentMethod | 'payout';
  status: 'Successful' | 'Pending' | 'Failed';
  date: string;
};

export type Lease = {
  id: string;
  listingId: string;
  tenantId: string;
  start: string;
  end: string;
  annualRent: number;
  plan: RentPlan;
  status: 'Active' | 'Ended';
};

export type RentPlan = 'annual' | 'biannual' | 'quarterly';

export type Booking = {
  id: string;
  listingId: string;
  userId: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  rooms: number;
  total: number;
  paid: number;
  status: 'Confirmed' | 'Reserved' | 'Completed' | 'Cancelled';
  createdAt: string;
};

export type SalePlan = 'outright' | 'installment-6' | 'installment-12';

export type Purchase = {
  id: string;
  listingId: string;
  userId: string;
  plan: SalePlan;
  total: number;
  schedule: { id: string; label: string; due: string; amount: number; status: 'Paid' | 'Due' | 'Upcoming' }[];
  status: 'Completed' | 'In progress';
  createdAt: string;
};

export type Bill = {
  /** The lease that it belongs to. */
  deal?: string;
  id: string;
  userId: string;
  listingId: string;
  label: string;
  amount: number;
  dueDate: string;
  status: 'Due' | 'Paid';
};

export type RepairStatus = 'Reported' | 'Assigned' | 'Accepted' | 'In progress' | 'Completed' | 'Confirmed' | 'Declined';

export type Repair = {
  id: string;
  listingId: string;
  reportedBy: string;
  category: string;
  urgency: 'Normal' | 'Urgent';
  description: string;
  status: RepairStatus;
  repairerId: string | null;
  scheduledFor: string;
  cost: number;
  payout: 'Not due' | 'Due' | 'Paid';
  history: { status: string; date: string }[];
  createdAt: string;
};

/** A bank account that Six Paths pays into. `number` is locked (lib/private.ts) and never leaves the server like that. */
export type Payee = { bank: string; name: string; last4: string; number?: string; changedAt: string };

/** Money from a client that belongs to somebody else. See lib/owed.ts. */
export type Owed = {
  id: string;
  /** owner: the property owner's part of one payment. deposit: a caution deposit that we keep for the client. */
  kind: 'owner' | 'deposit';
  listingId: string;
  listerId: string | null;
  /** The client who paid. */
  userId: string;
  /** The lease, booking or purchase that the money is for. */
  deal: string;
  reference: string;
  label: string;
  /** What the client paid, without the caution deposit. */
  paid: number;
  /** The commission that came out of this payment, and what is still to come from the next ones. */
  commission: number;
  commissionLeft: number;
  /** What we must pay out. */
  amount: number;
  status: 'Due' | 'Paid' | 'Held' | 'Returned';
  /** We pay out from this day. For a deposit: the day the lease or stay ends. */
  ready: string;
  date: string;
  paidAt?: string;
  /** Bank and last digits of the account that we paid. */
  paidTo?: string;
  /** Deposits: what the client got back, and why it was less. */
  returned?: number;
  reason?: string;
};

export type Commission = {
  id: string;
  agentId: string | null;
  listingId: string;
  deal: string;
  dealValue: number;
  agentAmount: number;
  companyAmount: number;
  status: 'Pending' | 'Due' | 'Paid';
  date: string;
};

export type Lead = {
  id: string;
  listingId: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  status: 'New' | 'Contacted' | 'Closed';
  createdAt: string;
};

export type Notice = { id: string; userId: string; text: string; date: string; read: boolean };

export type Settings = {
  /** Total commission charged on a deal, in percent. */
  commissionTotal: number;
  /** Agent's share when the listing is under an agent, in percent of deal value. */
  agentShare: number;
  /** Six Paths' commission on owner-listed deals, independent of agent commission. */
  ownerCommission?: number;
  /** Six Paths' fee on repair jobs, in percent. Structure still to be decided. */
  repairFee: number;
  /** Where customers send bank transfers. Not set: transfers are closed. */
  bank?: { bank: string; name: string; number: string };
  /** Monthly tiers for listers: price in Naira, and how many listings fit. Not set means the prices in lib/plans.ts. */
  tiers?: { id: TierId; price: number; limit: number }[];
};

/** A payment that waits for proof. The action runs only after Monnify or an admin confirms the money. */
export type PaymentIntent = {
  reference: string;
  /** Monnify's own reference. */
  transaction: string;
  userId: string;
  action: Action;
  amount: number;
  label: string;
  listingId: string | null;
  /** The price that the payer saw. See lib/prices.ts. */
  terms?: { price: number; extraFee: number; deposit: number; locked?: boolean };
  /** Credited: paid, but the action was no longer possible, so the money went to the wallet. */
  status: 'Pending' | 'Review' | 'Rejected' | 'Done' | 'Credited';
  /** Bank transfers that an admin checks. `receipt` is the ID of the file. */
  manual?: { receipt?: string; type?: 'jpg' | 'pdf'; sender?: string; sentAt?: string; reason?: string; by?: string };
  /** What the payer sees when it is finished. */
  message?: string;
  createdAt: string;
};

export type Activity = { id: string; userId: string; name: string; text: string; date: string };

/** Times (ms) of recent requests under one name. See lib/limit.ts. */
export type Limit = { id: string; times: number[] };

/** A set of records. Actions get only the ones that they need. See lib/scope.ts. */
export type Store = {
  listings: Listing[];
  users: User[];
  payments: Payment[];
  leases: Lease[];
  bookings: Booking[];
  purchases: Purchase[];
  bills: Bill[];
  repairs: Repair[];
  commissions: Commission[];
  owed: Owed[];
  leads: Lead[];
  notices: Notice[];
  /** Payments sent to Monnify. */
  intents: PaymentIntent[];
  /** What admins did. */
  activity: Activity[];
  limits: Limit[];
  settings: Settings;
};
