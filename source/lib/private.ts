import { sign } from './auth';

/**
 * Locks ID numbers before they are saved, so a copy of the database does not reveal them. An admin sees the
 * number only while it waits for review. After the decision only the last 4 characters are kept.
 */
const PREFIX = 'enc:';
const hex = (b: Uint8Array) => Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
const bytes = (h: string) => Uint8Array.from(h.match(/../g) ?? [], x => parseInt(x, 16));
const key = async () => crypto.subtle.importKey('raw', bytes(await sign('id-details')), 'AES-GCM', false, ['encrypt', 'decrypt']);

export async function seal(text: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(), new TextEncoder().encode(text));
  return PREFIX + hex(iv) + hex(new Uint8Array(data));
}

export async function unseal(value: string) {
  if (!value.startsWith(PREFIX)) return value;
  const all = bytes(value.slice(PREFIX.length));
  try {
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.slice(0, 12) }, await key(), all.slice(12)));
  } catch {
    // AUTH_SECRET changed since it was saved.
    return 'Not readable. Ask for it again.';
  }
}
