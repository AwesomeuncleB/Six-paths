import { photoUrl } from './photos';
import type { Listing } from './types';

export type ListingPhoto = { src: string; alt: string; label: string };

/**
 * Photos for the sample listings. To change one, put the file in public/photos and edit its line here.
 * Sources are in IMAGE_CREDITS.md.
 */
export const listingPhotos: Record<string, ListingPhoto> = {
  'l-rent-1': { src: '/photos/bungalow-barnawa-kaduna.webp', label: 'Outside', alt: 'Single-storey house behind a compound wall and gate' },
  'l-rent-2': { src: '/photos/duplex-kawo-kaduna.webp', label: 'Outside', alt: 'Two-storey duplex with balconies' },
  'l-rent-3': { src: '/photos/flat-wuse-2-abuja.webp', label: 'Living room', alt: 'Living room with a corner sofa, two chairs and an air conditioner' },
  'l-sale-1': { src: '/photos/terrace-ungwan-rimi-kaduna.webp', label: 'Outside', alt: 'Row of terrace houses with pitched roofs' },
  'l-sale-2': { src: '/photos/detached-house-lekki-lagos.webp', label: 'Outside', alt: 'Large detached house behind a long boundary wall' },
  'l-sale-3': { src: '/photos/semi-detached-duplex-gwarinpa-abuja.webp', label: 'Outside', alt: 'Semi-detached duplex with a brick and white front' },
  'l-short-1': { src: '/photos/shortlet-living-room-maitama-abuja.webp', label: 'Living room', alt: 'Bright living room with two cream sofas and a low table' },
  'l-short-2': { src: '/photos/studio-shortlet-malali-kaduna.webp', label: 'Bedroom', alt: 'Studio room with a bed, desk and television' },
  'l-hotel-1': { src: '/photos/deluxe-hotel-room-kaduna.webp', label: 'Bedroom', alt: 'Hotel room with a king bed and a green headboard' },
  'l-hotel-2': { src: '/photos/executive-suite-kaduna.webp', label: 'Bedroom', alt: 'Hotel suite with a king bed, a sofa and a desk' },
  'l-shop-1': { src: '/photos/shop-interior-kaduna-central.webp', label: 'Inside', alt: 'Shop with clothes rails, shelves and a display table' },
  'l-shop-2': { src: '/photos/kiosk-kano-road-kaduna.webp', label: 'Outside', alt: 'Small blue kiosk with a serving counter' },
  'l-office-1': { src: '/photos/open-plan-office-central-area-abuja.webp', label: 'Inside', alt: 'Open-plan office with rows of white desks' },
  'l-office-2': { src: '/photos/private-office-barnawa-kaduna.webp', label: 'Inside', alt: 'Small private office with a corner desk and a window' },
  'l-land-1': { src: '/photos/residential-plot-millennium-city-kaduna.webp', label: 'Plot', alt: 'Open plot of red earth with trees behind' },
  'l-land-2': { src: '/photos/commercial-plot-kubwa-abuja.webp', label: 'Plot', alt: 'Open land beside a road, seen from the air' },
  'l-pending': { src: '/photos/flat-sabon-tasha-kaduna.webp', label: 'Outside', alt: 'Family compound with blue shutters and a front wall' },
};

export const heroPhoto = { src: '/photos/two-storey-house-palm-trees.webp', alt: 'Two-storey house with palm trees and a stone wall, with the lights on' };

/** One stock photo for each type of property, for the home page. */
export const typePhotos: Record<Listing['category'], string> = {
  'house-rent': '/photos/duplex-kawo-kaduna.webp', 'house-sale': '/photos/detached-house-lekki-lagos.webp',
  shortlet: '/photos/shortlet-living-room-maitama-abuja.webp', hotel: '/photos/deluxe-hotel-room-kaduna.webp',
  shop: '/photos/shop-interior-kaduna-central.webp', office: '/photos/open-plan-office-central-area-abuja.webp',
  land: '/photos/residential-plot-millennium-city-kaduna.webp',
};

type Shown = Pick<Listing, 'id' | 'image' | 'title' | 'photos'>;
const uploaded = (l: Shown): ListingPhoto[] => (l.photos ?? []).map((id, i) => ({ src: photoUrl(id), alt: `${l.title}, photo ${i + 1}`, label: i ? `Photo ${i + 1}` : 'Main photo' }));

/** The main photo of a listing, or null when it has none. Old stock links do not count as photos of the listing. */
export function coverOf(l: Shown): ListingPhoto | null {
  if (l.photos?.length) return uploaded(l)[0];
  return listingPhotos[l.id] ?? (l.image.startsWith('/photos/') ? { src: l.image, alt: l.title, label: 'Main photo' } : null);
}

/** Inside photos by room. Each photo matches its label. */
const rooms: Record<string, ListingPhoto[]> = {
  'l-rent-1': [
    { src: '/photos/bungalow-barnawa-kaduna-living-room.webp', label: 'Living room', alt: 'Living room with a teal sofa and a low table' },
    { src: '/photos/bungalow-barnawa-kaduna-kitchen.webp', label: 'Kitchen', alt: 'Kitchen with dark cabinets and white worktops' },
    { src: '/photos/bungalow-barnawa-kaduna-bedroom.webp', label: 'Bedroom', alt: 'Bedroom with a double bed and a wood floor' },
    { src: '/photos/bungalow-barnawa-kaduna-bathroom.webp', label: 'Bathroom', alt: 'Bathroom with a basin, a large mirror and a toilet' },
  ],
  'l-rent-2': [
    { src: '/photos/duplex-kawo-kaduna-living-room.webp', label: 'Living room', alt: 'Living room with a tan corner sofa' },
    { src: '/photos/duplex-kawo-kaduna-kitchen.webp', label: 'Kitchen', alt: 'Long kitchen with dark cabinets on two sides' },
    { src: '/photos/duplex-kawo-kaduna-bedroom.webp', label: 'Bedroom', alt: 'Bedroom with a double bed and wood shelves' },
    { src: '/photos/duplex-kawo-kaduna-bathroom.webp', label: 'Bathroom', alt: 'Bathroom with a shower, a toilet and a lit mirror' },
  ],
  'l-rent-3': [
    { src: '/photos/flat-wuse-2-abuja-kitchen.webp', label: 'Kitchen', alt: 'White kitchen with an island and stools' },
    { src: '/photos/flat-wuse-2-abuja-bedroom.webp', label: 'Bedroom', alt: 'Bedroom with a desk and a large bed' },
    { src: '/photos/flat-wuse-2-abuja-bathroom.webp', label: 'Bathroom', alt: 'Bathroom with a bath and a glass shower' },
    { src: '/photos/flat-wuse-2-abuja-dining.webp', label: 'Dining', alt: 'Dining table with six black chairs' },
  ],
  'l-sale-1': [
    { src: '/photos/terrace-ungwan-rimi-kaduna-living-room.webp', label: 'Living room', alt: 'Living room with a long sofa and a glass table' },
    { src: '/photos/terrace-ungwan-rimi-kaduna-kitchen.webp', label: 'Kitchen', alt: 'Kitchen with wood cabinets and a gas cooker' },
    { src: '/photos/terrace-ungwan-rimi-kaduna-bedroom.webp', label: 'Bedroom', alt: 'Bedroom with a double bed and two lamps' },
    { src: '/photos/terrace-ungwan-rimi-kaduna-bathroom.webp', label: 'Bathroom', alt: 'Bathroom with a basin and a stone wall' },
  ],
  'l-sale-2': [
    { src: '/photos/detached-house-lekki-lagos-living-room.webp', label: 'Living room', alt: 'Large living room with pale sofas' },
    { src: '/photos/detached-house-lekki-lagos-kitchen.webp', label: 'Kitchen', alt: 'White kitchen with a curved marble counter' },
    { src: '/photos/detached-house-lekki-lagos-bedroom.webp', label: 'Bedroom', alt: 'Large bedroom with a desk and an armchair' },
    { src: '/photos/detached-house-lekki-lagos-bathroom.webp', label: 'Bathroom', alt: 'Marble bathroom with a shower and a lit mirror' },
  ],
  'l-sale-3': [
    { src: '/photos/duplex-gwarinpa-abuja-living-room.webp', label: 'Living room', alt: 'Living room with a cream sofa and wood panels' },
    { src: '/photos/duplex-gwarinpa-abuja-kitchen.webp', label: 'Kitchen', alt: 'Cream kitchen with a gas hob' },
    { src: '/photos/duplex-gwarinpa-abuja-bedroom.webp', label: 'Bedroom', alt: 'Bedroom with a grey bed and two plants' },
    { src: '/photos/duplex-gwarinpa-abuja-bathroom.webp', label: 'Bathroom', alt: 'Bathroom with a white bath and a shelf' },
  ],
  'l-short-1': [
    { src: '/photos/shortlet-maitama-abuja-kitchen.webp', label: 'Kitchen', alt: 'Kitchen with an island and two stools' },
    { src: '/photos/shortlet-maitama-abuja-bedroom.webp', label: 'Bedroom', alt: 'Bedroom with a large bed and white curtains' },
    { src: '/photos/shortlet-maitama-abuja-bathroom.webp', label: 'Bathroom', alt: 'Bathroom basin below a round lit mirror' },
    { src: '/photos/shortlet-maitama-abuja-dining.webp', label: 'Dining', alt: 'Dining table with six chairs beside the kitchen' },
  ],
  'l-short-2': [
    { src: '/photos/studio-malali-kaduna-kitchen.webp', label: 'Kitchen', alt: 'Small kitchen with a table and an air conditioner' },
    { src: '/photos/studio-malali-kaduna-bathroom.webp', label: 'Bathroom', alt: 'Bathroom with a dark wall and a round mirror' },
  ],
  'l-pending': [
    { src: '/photos/flat-sabon-tasha-kaduna-living-room.webp', label: 'Living room', alt: 'Living room with a brown sofa beside a window' },
    { src: '/photos/flat-sabon-tasha-kaduna-kitchen.webp', label: 'Kitchen', alt: 'Kitchen with wood cabinets and a black worktop' },
    { src: '/photos/flat-sabon-tasha-kaduna-bedroom.webp', label: 'Bedroom', alt: 'Bedroom with a large bed and wide windows' },
  ],
};

/** The cover, then the inside photos. Empty when the listing has no photos. */
export function photosOf(l: Shown): ListingPhoto[] {
  if (l.photos?.length) return uploaded(l);
  const cover = coverOf(l);
  return cover ? [cover, ...(rooms[l.id] ?? [])] : [];
}

export const ownerPhoto = { src: '/photos/two-storey-house-garden.webp', alt: 'Two-storey white house with a garden and a front wall' };
