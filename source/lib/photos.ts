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

export const pickPhoto = (c: Category, n: number) => unsplash(photoPool[c][n % photoPool[c].length]);
