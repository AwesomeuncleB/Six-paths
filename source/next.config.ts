import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pin the project root so a stray lockfile in a parent folder is not picked up.
  turbopack: { root: process.cwd() },
  images: { formats: ['image/avif', 'image/webp'], qualities: [60], minimumCacheTTL: 60 * 60 * 24 * 31 },
  // Put titles and share tags in the first part of the page for every visitor, not only for known crawlers.
  htmlLimitedBots: /.*/,
  async headers() {
    const days = (n: number) => [{ key: 'Cache-Control', value: `public, max-age=${n * 86400}` }];
    return [
      { source: '/photos/:path*', headers: days(30) },
      { source: '/share/:path*', headers: days(30) },
      { source: '/fonts/:path*', headers: days(365) },
      // Search engines skip the whole site until SEARCH_INDEXING=on is set for the build.
      ...(process.env.SEARCH_INDEXING === 'on' ? [] : [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }] }]),
    ];
  },
};

export default nextConfig;
