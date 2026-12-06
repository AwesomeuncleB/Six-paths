import { sessionUserId } from './auth';
import { getStore } from './store';

/** The signed-in user, or null. Suspended accounts are treated as signed out. */
export async function currentUser() {
  const id = await sessionUserId();
  if (!id) return null;
  const store = await getStore();
  const user = store.users.find(u => u.id === id);
  if (!user || user.status === 'Suspended') return null;
  return { user, store };
}
