import { readSession, userOf } from './auth';
import { getStore } from './store';

/** The signed-in user, or null. */
export async function currentUser() {
  const session = await readSession();
  if (!session) return null;
  const store = await getStore();
  const user = userOf(store, session);
  return user ? { user, store } : null;
}
