import { siteUrl } from './seo';

/**
 * The admin area can have its own address, such as admin.example.com. Set ADMIN_HOST to turn this on. Admins can then
 * sign in only there, and nobody else can. A sign-in cookie belongs to one address, so the two never share a session.
 */
export const adminHost = () => process.env.ADMIN_HOST?.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '') || null;
export const isAdminHost = (host: string | null) => !!adminHost() && host?.toLowerCase() === adminHost();
/** Is this the right address for an account with this role? */
export const rightHost = (role: string, host: string | null) => !adminHost() || (role === 'admin') === isAdminHost(host);
export const adminUrl = () => { const h = adminHost(); return h ? `${/^(.+\.)?localhost(:|$)/.test(h) ? 'http' : 'https'}://${h}` : siteUrl; };
