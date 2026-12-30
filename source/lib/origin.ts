/** The public address of this site. Set NEXT_PUBLIC_SITE_URL in production: behind some hosts the request shows an internal address. */
export const siteOrigin = (request: Request) => (process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin).replace(/\/$/, '');
