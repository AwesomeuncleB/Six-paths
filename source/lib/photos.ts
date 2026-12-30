import type { Store } from './types';

/** Rules for uploaded photos that the browser and the server share. Photos are JPEG, made smaller in the browser first. */
export const MAX_PHOTOS = 12;
export const MAX_PHOTO_BYTES = 600_000;
export const photoId = /^[0-9a-f]{32}$/;
export const photoUrl = (id: string) => `/api/photos/${id}`;

/** Photos that something still shows. */
export const usedPhotos = (s: Store) => new Set([...s.listings.flatMap(l => l.photos ?? []), ...s.users.flatMap(u => u.photo ?? [])]);
