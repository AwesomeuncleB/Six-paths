import type { Listing } from './types';

/** Can the public see this listing? Not while it waits for approval, and not while the person who listed it is suspended. */
export const isListed = (l: Listing) => l.status !== 'Pending approval' && !l.hidden;
