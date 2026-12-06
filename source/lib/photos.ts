import type { Category } from './types';

/** Stock photos from Unsplash (free to use), served from Unsplash's CDN. Replace with real listing photos when available. */
export const unsplash = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=70`;

export const photoPool: Record<Category, string[]> = {
  'house-rent': ['1564013799919-ab600027ffc6', '1570129477492-45c003edd2be', '1522708323590-d24dbb6b0267', '1568605114967-8130f3a36994'],
  'house-sale': ['1580587771525-78b9dba3b914', '1600596542815-ffad4c1539a9', '1600585154340-be6161a56a0c', '1512917774080-9991f1c4c750', '1605276374104-dee2a0ed3cd6'],
  shortlet: ['1502672260266-1c1ef2d93688', '1493809842364-78817add7ffb', '1560448204-e02f11c3d0e2', '1484154218962-a197022b5858'],
  hotel: ['1611892440504-42a792e24d32', '1582719478250-c89cae4dc85b', '1566665797739-1674de7a421a', '1590490360182-c33d57733427', '1631049307264-da0ec9d70304'],
  shop: ['1528698827591-e19ccd7bc23d', '1441986300917-64674bd600d8', '1567401893414-76b7b1e5a7a5', '1604719312566-8912e9227c6a'],
  office: ['1497366216548-37526070297c', '1524758631624-e2822e304c36', '1497366811353-6870744d04b2', '1604328698692-f76ea9498e76'],
  land: ['1500382017468-9049fed747ef', '1500076656116-558758c991c1'],
};

/** Local image shown if a remote photo fails to load. */
export const fallbackPhoto: Record<Category, string> = {
  'house-rent': '/home-4.jpg', 'house-sale': '/home-2.jpg', shortlet: '/home-1.jpg',
  hotel: '/art/hotel.svg', shop: '/art/shop.svg', office: '/art/office.svg', land: '/art/land.svg',
};

/** Verified interior shots by room, used for house and shortlet galleries. */
const rooms: { label: string; ids: string[] }[] = [
  { label: 'Living room', ids: ['1600210492486-724fe5c67fb0', '1600607687939-ce8a6c25118c', '1586023492125-27b2c045efd7', '1600121848594-d8644e57abab', '1560185007-cde436f6a4d0', '1502672260266-1c1ef2d93688', '1617806118233-18e1de247200', '1631679706909-1844bbd07221', '1522708323590-d24dbb6b0267'] },
  { label: 'Kitchen', ids: ['1556911220-bff31c812dba', '1484154218962-a197022b5858', '1600489000022-c2086d79f9d4'] },
  { label: 'Bedroom', ids: ['1505693416388-ac5ce068fe85', '1616594039964-ae9021a400a0', '1615874959474-d609969a20ed', '1595526114035-0d45ed16cfbf'] },
  { label: 'Bathroom', ids: ['1552321554-5fefe8c9ef14', '1584622650111-993a426fbf0a', '1620626011761-996317b8d101'] },
  { label: 'Dining', ids: ['1600566753190-17f0baa2a6c3', '1493809842364-78817add7ffb'] },
];

/** A set of inside photos (living room, kitchen, bedroom, bathroom, dining), varied by n. */
export function interiorGallery(n: number) {
  return rooms.map((r, i) => ({ label: r.label, src: unsplash(r.ids[(n + i) % r.ids.length]) }));
}

export const hasInterior = (c: Category) => c === 'house-rent' || c === 'house-sale' || c === 'shortlet';

export const pickPhoto = (c: Category, n: number) => unsplash(photoPool[c][n % photoPool[c].length]);
