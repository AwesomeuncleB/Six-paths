import type { Listing } from './types';

/** Can the public see this listing? Not while it waits for approval, while its lister turned it off, or while the lister is suspended. */
export const isListed = (l: Listing) => l.status !== 'Pending approval' && !l.hidden && !l.off;
