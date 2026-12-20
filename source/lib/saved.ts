/** Saved listings live in one cookie in the visitor's browser. Nothing goes in the database. */
export const SAVED_COOKIE = 'saved';
export const parseSaved = (v: string | undefined) => (v ? decodeURIComponent(v).split(',').filter(Boolean) : []);
