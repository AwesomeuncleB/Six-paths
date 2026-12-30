import { cache } from 'react';
import { readSession, userOf } from './auth';
import { find, read } from './db';

/** The signed-in user, or null. A page and its layout share one read. */
export const currentUser = cache(async () => {
  const session = await readSession();
  if (!session) return null;
  const [users] = await read(find('users', { id: session.userId }));
  return userOf(users, session);
});
