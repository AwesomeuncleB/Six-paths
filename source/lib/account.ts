/** Sign-in rules that the forms and the server share. */
export const MIN_PASSWORD = 8;

/** One format for every phone number: +2348031234567. Nigerian mobile numbers can start with 0, 234 or +234. Others need + and the country code. */
export function normalizePhone(input: string) {
  const v = input.replace(/[\s().-]/g, '');
  const local = v.match(/^(?:\+?234|0)0?([789]\d{9})$/);
  if (local) return `+234${local[1]}`;
  return /^\+(?!234)[1-9]\d{7,14}$/.test(v) ? v : null;
}

/** Where to go after sign-in. Only pages of this site. */
export const safeNext = (v: string | null | undefined) => (v && /^\/(?![/\\])/.test(v) ? v : '/dashboard');
