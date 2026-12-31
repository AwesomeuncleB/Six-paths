import type { Listing } from './types';

/** A listing without the notes that visitors must not see. */
export function forVisitors(l: Listing): Listing {
  const copy = { ...l };
  delete copy.holds;
  delete copy.priceLog;
  delete copy.payee;
  return copy;
}

/** Can the public see this listing? Not while it waits for approval, while its lister turned it off, or while the lister is suspended. */
export const isListed = (l: Listing) => l.status !== 'Pending approval' && !l.hidden && !l.off;
