import type { Listing, Store } from './types';

/** Can the public see this listing? Not while it waits for approval, and not while the person who listed it is suspended. */
export const isListed = (s: Pick<Store, 'users'>, l: Listing) => l.status !== 'Pending approval' && !(l.agentId && s.users.some(u => u.id === l.agentId && u.status === 'Suspended'));
