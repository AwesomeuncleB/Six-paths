import type { Category, Listing, PayFlow, RentPlan, SalePlan } from './types';

export const cities = ['Kaduna', 'Abuja', 'Lagos', 'Kano'];

export const categories: { id: Category; label: string; short: string; flow: PayFlow; unit: string; blurb: string }[] = [
  { id: 'house-rent', label: 'Houses for rent', short: 'Rent', flow: 'rent', unit: '/ year', blurb: 'Flats, duplexes and bungalows on yearly leases' },
  { id: 'house-sale', label: 'Houses for sale', short: 'Buy', flow: 'sale', unit: '', blurb: 'Homes to own outright or on interest-free plans' },
  { id: 'shortlet', label: 'Shortlets', short: 'Shortlets', flow: 'shortlet', unit: '/ night', blurb: 'Furnished apartments by the night' },
  { id: 'hotel', label: 'Hotel rooms', short: 'Hotels', flow: 'hotel', unit: '/ night', blurb: 'Rooms in partner hotels' },
  { id: 'shop', label: 'Shop spaces', short: 'Shops', flow: 'rent', unit: '/ year', blurb: 'Retail units in plazas and markets' },
  { id: 'office', label: 'Office spaces', short: 'Offices', flow: 'rent', unit: '/ year', blurb: 'Offices and co-working floors' },
  { id: 'land', label: 'Land for sale', short: 'Land', flow: 'sale', unit: '', blurb: 'Titled plots for homes and business' },
];

export const categoryOf = (id: Category) => categories.find(c => c.id === id)!;
export const flowOf = (l: Pick<Listing, 'category'>) => categoryOf(l.category).flow;

export const money = (n: number) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(Math.round(n));

export const compactMoney = (n: number) => {
  if (n >= 1e9) return `₦${(n / 1e9).toFixed(1).replace(/\.0$/, '')}B`;
  if (n >= 1e6) return `₦${(n / 1e6).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1e3) return `₦${Math.round(n / 1e3)}k`;
  return `₦${n}`;
};

export const shortDate = (s: string) =>
  s ? new Date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Not set';

export const DAY = 86400000;
export const daysBetween = (a: string, b: string) => Math.round((new Date(b).getTime() - new Date(a).getTime()) / DAY);

export const rentPlans: { id: RentPlan; label: string; parts: number; months: number }[] = [
  { id: 'annual', label: 'Pay yearly', parts: 1, months: 12 },
  { id: 'biannual', label: 'Every 6 months', parts: 2, months: 6 },
  { id: 'quarterly', label: 'Every 3 months', parts: 4, months: 3 },
];

export const salePlans: { id: SalePlan; label: string; months: number; depositPct: number }[] = [
  { id: 'outright', label: 'Outright payment', months: 0, depositPct: 100 },
  { id: 'installment-6', label: '6-month plan', months: 6, depositPct: 30 },
  { id: 'installment-12', label: '12-month plan', months: 12, depositPct: 40 },
];

export type QuoteLine = { label: string; amount: number; note?: string };
export type Quote = { lines: QuoteLine[]; dueNow: number; total: number; summary: string };

/** Rent for shops, offices and houses. First payment carries the caution deposit and service charge. */
export function rentQuote(l: Listing, plan: RentPlan, renewal = false): Quote {
  const p = rentPlans.find(x => x.id === plan)!;
  const part = l.price / p.parts;
  const lines: QuoteLine[] = [{ label: p.parts === 1 ? 'Rent (12 months)' : `Rent, first ${p.months} months`, amount: part }];
  if (l.extraFee) lines.push({ label: 'Service charge (yearly)', amount: l.extraFee });
  if (!renewal && l.deposit) lines.push({ label: 'Caution deposit', amount: l.deposit, note: 'Refunded at move-out' });
  const dueNow = lines.reduce((s, x) => s + x.amount, 0);
  return {
    lines,
    dueNow,
    total: l.price + l.extraFee + (renewal ? 0 : l.deposit),
    summary: p.parts === 1 ? 'One payment for the full year' : `${p.parts} equal payments of ${money(part)}, no interest`,
  };
}

export function stayQuote(l: Listing, nights: number, guestsOrRooms: number, hotelMode: 'full' | 'reserve' = 'full'): Quote {
  const n = Math.max(1, nights);
  if (flowOf(l) === 'hotel') {
    const rooms = Math.max(1, guestsOrRooms);
    const total = l.price * n * rooms;
    const lines: QuoteLine[] = [{ label: `${money(l.price)} × ${n} night${n > 1 ? 's' : ''} × ${rooms} room${rooms > 1 ? 's' : ''}`, amount: total }];
    const dueNow = hotelMode === 'reserve' ? l.price * rooms : total;
    return { lines, dueNow, total, summary: hotelMode === 'reserve' ? `Pay the first night now, ${money(total - dueNow)} at check-in` : 'Paid in full, nothing due at check-in' };
  }
  const lines: QuoteLine[] = [{ label: `${money(l.price)} × ${n} night${n > 1 ? 's' : ''}`, amount: l.price * n }];
  if (l.extraFee) lines.push({ label: 'Cleaning fee', amount: l.extraFee });
  if (l.deposit) lines.push({ label: 'Caution deposit', amount: l.deposit, note: 'Refunded after checkout' });
  const total = lines.reduce((s, x) => s + x.amount, 0);
  return { lines, dueNow: total, total, summary: 'Paid in full to confirm your stay' };
}

export function saleQuote(l: Listing, plan: SalePlan): Quote & { monthly: number; months: number } {
  const p = salePlans.find(x => x.id === plan)!;
  const deposit = Math.round((l.price * p.depositPct) / 100);
  const monthly = p.months ? Math.round((l.price - deposit) / p.months) : 0;
  const lines: QuoteLine[] = p.months
    ? [
        { label: `Initial deposit (${p.depositPct}%)`, amount: deposit },
        { label: `${p.months} monthly payments`, amount: l.price - deposit, note: `${money(monthly)} a month, no interest` },
      ]
    : [{ label: 'Full price', amount: l.price }];
  return { lines, dueNow: deposit, total: l.price, monthly, months: p.months, summary: p.months ? `Same total price, spread over ${p.months} months with no interest` : 'One payment, title transfer starts immediately' };
}

export const methods = [
  { id: 'card', label: 'Debit card', hint: 'Visa, Mastercard, Verve' },
  { id: 'transfer', label: 'Bank transfer', hint: 'Pay into a one-time account' },
  { id: 'ussd', label: 'USSD', hint: 'Dial from any bank line' },
  { id: 'wallet', label: 'Six Paths wallet', hint: 'Use your account balance' },
] as const;
