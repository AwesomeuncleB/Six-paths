import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // These two stop the dev server from adding its own notes file to the project.
  agentRules: false,
  experimental: { agentUpgrade: false, imgOptConcurrency: 1 },
  // Pin the project root so a stray lockfile in a parent folder is not picked up.
  turbopack: { root: process.cwd() },
  // WebP only: making AVIF photos needs so much memory that it restarted a 512 MB server.
  images: { formats: ['image/webp'], qualities: [60], minimumCacheTTL: 60 * 60 * 24 * 31 },
  // Put titles and share tags in the first part of the page for every visitor, not only for known crawlers.
  htmlLimitedBots: /.*/,
  async headers() {
    const days = (n: number) => [{ key: 'Cache-Control', value: `public, max-age=${n * 86400}` }];
    return [
      {
        source: '/:path*',
        headers: [
          // Other sites cannot show this one in a frame, change its base address, or receive its forms.
          { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
      { source: '/photos/:path*', headers: days(30) },
      { source: '/share/:path*', headers: days(30) },
      { source: '/fonts/:path*', headers: days(365) },
      // Search engines skip the whole site until SEARCH_INDEXING=on is set for the build.
      ...(process.env.SEARCH_INDEXING === 'on' ? [] : [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }] }]),
    ];
  },
};

export default nextConfig;
