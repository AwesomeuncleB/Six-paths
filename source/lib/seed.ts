import { hashPassword } from './auth';
import { hasInterior, interiorGallery, unsplash } from './photos';
import type { Listing, Store, User, Verification } from './types';
import { requiredChecks } from './verification';

export const STORE_VERSION = 5;

/** Password shared by every demo account. Listed in DEMO-ACCOUNTS.md at the repo root. */
export const DEMO_PASSWORD = 'Demo@1234';

export const demoAccounts = [
  { email: 'tenant@sixpaths.demo', role: 'tenant', label: 'Tenant', name: 'Emeka Chukwu' },
  { email: 'client@sixpaths.demo', role: 'tenant', label: 'Buyer / guest', name: 'Tunde Bakare' },
  { email: 'agent@sixpaths.demo', role: 'agent', label: 'Agent', name: 'Ngozi Adeyemi' },
  { email: 'repairer@sixpaths.demo', role: 'repairer', label: 'Repairer', name: 'Bola Okafor' },
  { email: 'admin@sixpaths.demo', role: 'admin', label: 'Admin', name: 'Six Paths Admin' },
] as const;

const iso = (offsetDays: number) => new Date(Date.now() + offsetDays * 86400000).toISOString();

let galleryCount = 0;

function listing(p: Partial<Listing> & Pick<Listing, 'id' | 'category' | 'title' | 'address' | 'area' | 'city' | 'price' | 'image' | 'description'>): Listing {
  galleryCount += 1;
  return {
    beds: 0, baths: 0, size: 0, amenities: [], status: 'Available', agentId: null, featured: false,
    extraFee: 0, deposit: 0, maxGuests: 0, detail: '', createdAt: iso(-60),
    gallery: hasInterior(p.category) ? interiorGallery(galleryCount) : undefined, ...p,
  };
}

export async function makeSeed(): Promise<Store> {
  const { hash, salt } = await hashPassword(DEMO_PASSWORD, 'sixpaths-demo-salt');
  const sample: Record<string, string> = { email: '', phone: '', id: 'NIN 1234 5678 901', address: '12 Constitution Road, Kaduna', company: 'Six Paths partner agency, RC 1234567', authority: 'Signed owner letters on file', ownership: 'C of O on file' };
  // Demo accounts arrive fully verified so every flow can be tried at once.
  const verifiedFor = (u: Pick<User, 'role' | 'lister' | 'email' | 'phone'>): Verification =>
    Object.fromEntries(requiredChecks(u).map(c => [c, { status: 'Verified', details: c === 'email' ? u.email : c === 'phone' ? u.phone : sample[c], file: ['email', 'phone'].includes(c) ? undefined : `${c}-document.pdf`, updatedAt: iso(-190) }]));
  const user = (u: Omit<User, 'passwordHash' | 'salt' | 'createdAt' | 'status'> & { status?: User['status'] }): User =>
    ({ status: 'Active', passwordHash: hash, salt, createdAt: iso(-200), verification: verifiedFor(u), ...u });

  const users: User[] = [
    user({ id: 'u-tenant', name: 'Emeka Chukwu', email: 'tenant@sixpaths.demo', phone: '0803 555 0101', role: 'tenant', wallet: 85000 }),
    user({ id: 'u-client', name: 'Tunde Bakare', email: 'client@sixpaths.demo', phone: '0803 555 0102', role: 'tenant', wallet: 250000 }),
    user({ id: 'u-agent', name: 'Ngozi Adeyemi', email: 'agent@sixpaths.demo', phone: '0803 555 0103', role: 'agent', wallet: 0 }),
    user({ id: 'u-agent2', name: 'Ibrahim Musa', email: 'ibrahim@sixpaths.demo', phone: '0803 555 0104', role: 'agent', wallet: 0 }),
    user({ id: 'u-rep', name: 'Bola Okafor', email: 'repairer@sixpaths.demo', phone: '0803 555 0105', role: 'repairer', wallet: 0, trade: 'Plumbing', rating: 4.9 }),
    user({ id: 'u-rep2', name: 'Chidi Eze', email: 'chidi@sixpaths.demo', phone: '0803 555 0106', role: 'repairer', wallet: 0, trade: 'Electrical', rating: 4.8 }),
    user({ id: 'u-rep3', name: 'Fatima Sani', email: 'fatima@sixpaths.demo', phone: '0803 555 0107', role: 'repairer', wallet: 0, trade: 'Painting & finishing', rating: 0, status: 'Pending', verification: {
      email: { status: 'Verified', details: 'fatima@sixpaths.demo', updatedAt: iso(-3) },
      phone: { status: 'Verified', details: '0803 555 0107', updatedAt: iso(-3) },
      id: { status: 'Submitted', details: "Driver's licence KAD 48213 AA01", file: 'drivers-licence.jpg', updatedAt: iso(-2) },
      address: { status: 'Submitted', details: '5 Ahmadu Bello Way, Kaduna', file: 'electricity-bill-oct.pdf', updatedAt: iso(-2) },
    } }),
    user({ id: 'u-admin', name: 'Six Paths Admin', email: 'admin@sixpaths.demo', phone: '0803 555 0100', role: 'admin', wallet: 0 }),
  ];

  const listings: Listing[] = [
    listing({ id: 'l-rent-1', category: 'house-rent', title: '3-bedroom bungalow, Barnawa', address: '7 Yakowa Road, Barnawa', area: 'Barnawa', city: 'Kaduna', price: 1800000, beds: 3, baths: 2, size: 240, image: unsplash('1564013799919-ab600027ffc6'), amenities: ['Borehole', 'Fitted kitchen', 'Gated compound', 'Prepaid meter'], description: 'Bright bungalow on a quiet side street, freshly repainted with a fitted kitchen and a small front garden. Five minutes from Kaduna Polytechnic.', agentId: 'u-agent', featured: true, extraFee: 120000, deposit: 150000 }),
    listing({ id: 'l-rent-2', category: 'house-rent', title: '4-bedroom duplex, Kawo', address: '18 Ahmadu Bello Way, Kawo', area: 'Kawo', city: 'Kaduna', price: 4200000, beds: 4, baths: 4, size: 420, image: unsplash('1570129477492-45c003edd2be'), amenities: ['Solar backup', "Boys' quarters", 'Parking for 2', 'Borehole'], description: "Spacious duplex with boys' quarters, solar backup and a private compound. Close to Kawo market.", status: 'Occupied', extraFee: 200000, deposit: 350000 }),
    listing({ id: 'l-rent-3', category: 'house-rent', title: '2-bedroom flat, Wuse 2', address: '14 Aminu Kano Crescent, Wuse 2', area: 'Wuse 2', city: 'Abuja', price: 3500000, beds: 2, baths: 2, size: 140, image: unsplash('1522708323590-d24dbb6b0267'), amenities: ['24h power', 'Security', 'Gym'], description: 'Serviced flat in a secure estate off Aminu Kano Crescent, walking distance to Banex.', agentId: 'u-agent2', featured: true, extraFee: 450000, deposit: 300000 }),
    listing({ id: 'l-sale-1', category: 'house-sale', title: '4-bedroom terrace, Ungwan Rimi', address: '9 Waff Road, Ungwan Rimi', area: 'Ungwan Rimi', city: 'Kaduna', price: 45000000, beds: 4, baths: 3, size: 300, image: unsplash('1580587771525-78b9dba3b914'), amenities: ['Estate security', 'Fitted kitchen', 'Garden', 'C of O'], description: 'Modern terrace house in a quiet estate with dedicated parking and a small garden.', agentId: 'u-agent', featured: true }),
    listing({ id: 'l-sale-2', category: 'house-sale', title: '5-bedroom detached, Lekki Phase 1', address: '3 Admiralty Way, Lekki Phase 1', area: 'Lekki', city: 'Lagos', price: 285000000, beds: 5, baths: 6, size: 600, image: unsplash('1600596542815-ffad4c1539a9'), amenities: ['Swimming pool', 'Cinema room', 'BQ', 'Governor’s consent'], description: 'Fully detached home with pool and cinema room in a gated Lekki street.', status: 'Reserved' }),
    listing({ id: 'l-sale-3', category: 'house-sale', title: '3-bedroom semi-detached, Gwarinpa', address: '6th Avenue, Gwarinpa', area: 'Gwarinpa', city: 'Abuja', price: 95000000, beds: 3, baths: 4, size: 280, image: unsplash('1600585154340-be6161a56a0c'), amenities: ['Estate road', 'BQ', 'Parking'], description: 'New-build semi-detached duplex, ready to move in.', agentId: 'u-agent2' }),
    listing({ id: 'l-short-1', category: 'shortlet', title: 'Luxury 2-bed shortlet, Maitama', address: '22 Gana Street, Maitama', area: 'Maitama', city: 'Abuja', price: 85000, beds: 2, baths: 2, size: 120, maxGuests: 4, image: unsplash('1502672260266-1c1ef2d93688'), amenities: ['Wi-Fi', '24h power', 'Netflix', 'Pool'], description: 'Fully furnished apartment with daily housekeeping and airport pick-up on request.', featured: true, extraFee: 15000, deposit: 50000 }),
    listing({ id: 'l-short-2', category: 'shortlet', title: 'Studio shortlet, Malali GRA', address: '3 Ali Akilu Road, Malali', area: 'Malali', city: 'Kaduna', price: 30000, beds: 1, baths: 1, size: 45, maxGuests: 2, image: unsplash('1493809842364-78817add7ffb'), amenities: ['Wi-Fi', 'Inverter', 'Kitchenette'], description: 'Compact furnished studio, ideal for business trips.', agentId: 'u-agent', extraFee: 5000, deposit: 20000 }),
    listing({ id: 'l-hotel-1', category: 'hotel', title: 'Deluxe room, Six Paths Suites', address: '1 Independence Way', area: 'Kaduna Central', city: 'Kaduna', price: 45000, beds: 1, baths: 1, size: 32, maxGuests: 2, detail: 'Deluxe king', image: unsplash('1611892440504-42a792e24d32'), amenities: ['Breakfast', 'Wi-Fi', 'Gym', 'Room service'], description: 'King room with breakfast for two, work desk and city view.', featured: true }),
    listing({ id: 'l-hotel-2', category: 'hotel', title: 'Executive suite, Six Paths Suites', address: '1 Independence Way', area: 'Kaduna Central', city: 'Kaduna', price: 95000, beds: 1, baths: 1, size: 60, maxGuests: 3, detail: 'Executive suite', image: unsplash('1582719478250-c89cae4dc85b'), amenities: ['Breakfast', 'Lounge access', 'Airport shuttle'], description: 'Suite with separate living area and lounge access.' }),
    listing({ id: 'l-shop-1', category: 'shop', title: 'Ground-floor shop, Ahmadu Bello Way', address: 'Plaza 12, Ahmadu Bello Way', area: 'Kaduna Central', city: 'Kaduna', price: 900000, size: 36, image: unsplash('1528698827591-e19ccd7bc23d'), amenities: ['Road frontage', 'Prepaid meter', 'Security'], description: 'Roadside shop in a busy plaza with good foot traffic.', agentId: 'u-agent', featured: true, extraFee: 60000, deposit: 90000 }),
    listing({ id: 'l-shop-2', category: 'shop', title: 'Kiosk unit, Kano Road Market', address: 'Block C, Kano Road Market', area: 'Kano Road', city: 'Kaduna', price: 350000, size: 12, image: unsplash('1441986300917-64674bd600d8'), amenities: ['Market security'], description: 'Lockable kiosk unit inside the market.', extraFee: 25000, deposit: 35000 }),
    listing({ id: 'l-office-1', category: 'office', title: 'Open-plan office, Central Area', address: 'Suite 4B, Ahmadu Bello Way', area: 'Central Area', city: 'Abuja', price: 6500000, size: 180, image: unsplash('1497366216548-37526070297c'), amenities: ['24h power', 'Lift', 'Parking', 'Fibre internet'], description: 'Fourth-floor office for 20 to 25 desks, with a meeting room.', agentId: 'u-agent2', featured: true, extraFee: 800000, deposit: 650000 }),
    listing({ id: 'l-office-2', category: 'office', title: 'Private office, Barnawa', address: '2 Kachia Road, Barnawa', area: 'Barnawa', city: 'Kaduna', price: 1200000, size: 40, image: unsplash('1524758631624-e2822e304c36'), amenities: ['Shared reception', 'Inverter'], description: 'Private office for a small team, with shared reception.', extraFee: 100000, deposit: 120000 }),
    listing({ id: 'l-land-1', category: 'land', title: '600 m² residential plot, Millennium City', address: 'Millennium City Layout', area: 'Millennium City', city: 'Kaduna', price: 12000000, size: 600, detail: 'Certificate of Occupancy', image: unsplash('1500382017468-9049fed747ef'), amenities: ['Dry land', 'Estate road', 'Survey plan'], description: 'Fenced, surveyed plot in a growing layout. Ready to build.', agentId: 'u-agent', featured: true }),
    listing({ id: 'l-land-2', category: 'land', title: '1,000 m² commercial plot, Kubwa', address: 'Kubwa Expressway', area: 'Kubwa', city: 'Abuja', price: 40000000, size: 1000, detail: 'Right of Occupancy', image: unsplash('1500076656116-558758c991c1'), amenities: ['Expressway frontage', 'Survey plan'], description: 'Commercial plot with frontage on Kubwa Expressway.' }),
    listing({ id: 'l-pending', category: 'house-rent', title: '1-bedroom flat, Sabon Tasha', address: '5 Independence Way, Sabon Tasha', area: 'Sabon Tasha', city: 'Kaduna', price: 600000, beds: 1, baths: 1, size: 60, image: unsplash('1484154218962-a197022b5858'), amenities: ['Borehole'], description: 'Self-contained flat in a family compound.', agentId: 'u-agent', status: 'Pending approval', extraFee: 30000, deposit: 60000, createdAt: iso(-2) }),
  ];

  return {
    version: STORE_VERSION,
    listings,
    users,
    leases: [
      { id: 'lease-1', listingId: 'l-rent-2', tenantId: 'u-tenant', start: iso(-320), end: iso(45), annualRent: 4200000, plan: 'biannual', status: 'Active' },
    ],
    bookings: [
      { id: 'bk-1', listingId: 'l-short-1', userId: 'u-client', checkIn: iso(12), checkOut: iso(15), nights: 3, guests: 2, rooms: 1, total: 320000, paid: 320000, status: 'Confirmed', createdAt: iso(-5) },
      { id: 'bk-2', listingId: 'l-hotel-1', userId: 'u-client', checkIn: iso(30), checkOut: iso(32), nights: 2, guests: 2, rooms: 1, total: 90000, paid: 45000, status: 'Reserved', createdAt: iso(-1) },
    ],
    purchases: [
      {
        id: 'pur-1', listingId: 'l-land-1', userId: 'u-client', plan: 'installment-6', total: 12000000, status: 'In progress', createdAt: iso(-95),
        schedule: [
          { id: 's0', label: 'Initial deposit', due: iso(-95), amount: 3600000, status: 'Paid' },
          ...Array.from({ length: 6 }, (_, i) => ({ id: `s${i + 1}`, label: `Month ${i + 1}`, due: iso(-65 + i * 30), amount: 1400000, status: (i < 2 ? 'Paid' : i === 2 ? 'Due' : 'Upcoming') as 'Paid' | 'Due' | 'Upcoming' })),
        ],
      },
    ],
    bills: [
      { id: 'bill-1', userId: 'u-tenant', listingId: 'l-rent-2', label: 'Second-half rent', amount: 2100000, dueDate: iso(-140), status: 'Paid' },
      { id: 'bill-2', userId: 'u-tenant', listingId: 'l-rent-2', label: 'Estate service charge', amount: 200000, dueDate: iso(10), status: 'Due' },
      { id: 'bill-3', userId: 'u-tenant', listingId: 'l-rent-2', label: 'Water & waste (Q4)', amount: 18000, dueDate: iso(5), status: 'Due' },
    ],
    payments: [
      { id: 'pay-1', reference: 'SP-7Q2K9A', userId: 'u-tenant', listingId: 'l-rent-2', kind: 'rent', label: 'Rent, first 6 months + deposit', amount: 2650000, method: 'transfer', status: 'Successful', date: iso(-320) },
      { id: 'pay-2', reference: 'SP-8M3D1C', userId: 'u-tenant', listingId: 'l-rent-2', kind: 'bill', label: 'Second-half rent', amount: 2100000, method: 'card', status: 'Successful', date: iso(-140) },
      { id: 'pay-3', reference: 'SP-2H6P0B', userId: 'u-tenant', listingId: null, kind: 'wallet-topup', label: 'Wallet top-up', amount: 100000, method: 'card', status: 'Successful', date: iso(-20) },
      { id: 'pay-4', reference: 'SP-4R8T5E', userId: 'u-client', listingId: 'l-land-1', kind: 'sale', label: 'Initial deposit, 6-month plan', amount: 3600000, method: 'transfer', status: 'Successful', date: iso(-95) },
      { id: 'pay-5', reference: 'SP-9X1Y7F', userId: 'u-client', listingId: 'l-land-1', kind: 'installment', label: 'Month 1', amount: 1400000, method: 'card', status: 'Successful', date: iso(-65) },
      { id: 'pay-6', reference: 'SP-3J5L2G', userId: 'u-client', listingId: 'l-land-1', kind: 'installment', label: 'Month 2', amount: 1400000, method: 'wallet', status: 'Successful', date: iso(-35) },
      { id: 'pay-7', reference: 'SP-6N0V4H', userId: 'u-client', listingId: 'l-short-1', kind: 'shortlet', label: '3 nights, Maitama shortlet', amount: 320000, method: 'card', status: 'Successful', date: iso(-5) },
      { id: 'pay-8', reference: 'SP-1C7W3J', userId: 'u-client', listingId: 'l-hotel-1', kind: 'hotel', label: 'First night deposit', amount: 45000, method: 'ussd', status: 'Successful', date: iso(-1) },
      { id: 'pay-9', reference: 'SP-5K2Z8M', userId: 'u-agent', listingId: 'l-rent-1', kind: 'commission-payout', label: 'Commission payout', amount: 144000, method: 'payout', status: 'Successful', date: iso(-150) },
      { id: 'pay-10', reference: 'SP-0P9Q6N', userId: 'u-rep', listingId: 'l-rent-2', kind: 'repair-payout', label: 'Bathroom tap replacement', amount: 12000, method: 'payout', status: 'Successful', date: iso(-40) },
    ],
    repairs: [
      { id: 'rep-1', listingId: 'l-rent-2', reportedBy: 'u-tenant', category: 'Plumbing', urgency: 'Normal', description: 'Kitchen sink is leaking under the counter.', status: 'Accepted', repairerId: 'u-rep', scheduledFor: iso(1), cost: 15000, payout: 'Not due', createdAt: iso(-3), history: [{ status: 'Reported', date: iso(-3) }, { status: 'Assigned', date: iso(-2) }, { status: 'Accepted', date: iso(-2) }] },
      { id: 'rep-2', listingId: 'l-rent-2', reportedBy: 'u-tenant', category: 'Electrical', urgency: 'Urgent', description: 'Two sockets in the living room stopped working after the last outage.', status: 'Reported', repairerId: null, scheduledFor: '', cost: 18000, payout: 'Not due', createdAt: iso(-1), history: [{ status: 'Reported', date: iso(-1) }] },
      { id: 'rep-3', listingId: 'l-rent-2', reportedBy: 'u-tenant', category: 'Plumbing', urgency: 'Normal', description: 'Bathroom tap in the master bedroom needed replacing.', status: 'Confirmed', repairerId: 'u-rep', scheduledFor: iso(-42), cost: 12000, payout: 'Paid', createdAt: iso(-45), history: [{ status: 'Reported', date: iso(-45) }, { status: 'Confirmed', date: iso(-41) }] },
      { id: 'rep-4', listingId: 'l-rent-1', reportedBy: 'u-admin', category: 'Plumbing', urgency: 'Normal', description: 'Replace the water heater valve before the next viewing.', status: 'Completed', repairerId: 'u-rep', scheduledFor: iso(-2), cost: 25000, payout: 'Not due', createdAt: iso(-6), history: [{ status: 'Reported', date: iso(-6) }, { status: 'Completed', date: iso(-1) }] },
      { id: 'rep-5', listingId: 'l-office-2', reportedBy: 'u-admin', category: 'Plumbing', urgency: 'Urgent', description: 'Toilet cistern keeps running in the shared restroom.', status: 'Assigned', repairerId: 'u-rep', scheduledFor: '', cost: 10000, payout: 'Not due', createdAt: iso(-1), history: [{ status: 'Reported', date: iso(-1) }, { status: 'Assigned', date: iso(-1) }] },
    ],
    commissions: [
      { id: 'com-1', agentId: 'u-agent', listingId: 'l-rent-1', deal: 'Yearly lease', dealValue: 1800000, agentAmount: 144000, companyAmount: 36000, status: 'Paid', date: iso(-160) },
      { id: 'com-2', agentId: 'u-agent', listingId: 'l-land-1', deal: 'Land sale, 6-month plan', dealValue: 12000000, agentAmount: 960000, companyAmount: 240000, status: 'Pending', date: iso(-95) },
      { id: 'com-3', agentId: 'u-agent', listingId: 'l-short-2', deal: 'Shortlet, 5 nights', dealValue: 155000, agentAmount: 12400, companyAmount: 3100, status: 'Due', date: iso(-12) },
      { id: 'com-4', agentId: 'u-agent', listingId: 'l-shop-1', deal: 'Shop lease', dealValue: 900000, agentAmount: 72000, companyAmount: 18000, status: 'Due', date: iso(-30) },
      { id: 'com-5', agentId: 'u-agent2', listingId: 'l-office-1', deal: 'Office lease', dealValue: 6500000, agentAmount: 520000, companyAmount: 130000, status: 'Due', date: iso(-20) },
      { id: 'com-6', agentId: null, listingId: 'l-rent-2', deal: 'Yearly lease', dealValue: 4200000, agentAmount: 0, companyAmount: 420000, status: 'Paid', date: iso(-320) },
      { id: 'com-7', agentId: null, listingId: 'l-short-1', deal: 'Shortlet, 3 nights', dealValue: 255000, agentAmount: 0, companyAmount: 25500, status: 'Paid', date: iso(-5) },
    ],
    leads: [
      { id: 'lead-1', listingId: 'l-sale-1', name: 'Halima Yusuf', email: 'halima@example.com', phone: '0809 111 2233', message: 'Can I inspect this Saturday?', status: 'New', createdAt: iso(-1) },
      { id: 'lead-2', listingId: 'l-rent-1', name: 'David Okon', email: 'david@example.com', phone: '0809 444 5566', message: 'Is the rent negotiable?', status: 'Contacted', createdAt: iso(-4) },
    ],
    notices: [
      { id: 'n-1', userId: 'u-tenant', text: 'Your rent for 18 Ahmadu Bello Way expires in 45 days. Renew to keep your home.', date: iso(0), read: false },
      { id: 'n-2', userId: 'u-tenant', text: 'Bola Okafor accepted your plumbing repair and will visit tomorrow.', date: iso(-2), read: false },
      { id: 'n-3', userId: 'u-agent', text: 'New enquiry from Halima Yusuf on the Ungwan Rimi terrace.', date: iso(-1), read: false },
      { id: 'n-4', userId: 'u-rep', text: 'New job: toilet cistern at 2 Kachia Road (urgent).', date: iso(-1), read: false },
      { id: 'n-5', userId: 'u-admin', text: 'Ngozi Adeyemi submitted a new listing for approval.', date: iso(-2), read: false },
      { id: 'n-6', userId: 'u-client', text: 'Month 3 payment of ₦1,400,000 for your Millennium City plot is due.', date: iso(-3), read: false },
    ],
    settings: { commissionTotal: 10, agentShare: 8, repairFee: 0 },
  };
}
