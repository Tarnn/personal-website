import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

// Baseline hardening for every response. (HSTS is already sent by Vercel.)
const SECURITY_HEADERS = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()',
  },
  // Opt out of AI training and text-and-data mining (W3C TDMRep; see also
  // /.well-known/tdmrep.json, robots.txt and src/middleware.ts).
  { key: 'tdm-reservation', value: '1' },
  { key: 'X-Robots-Tag', value: 'noai, noimageai' },
];

const IMMUTABLE_CACHE_HEADERS = [
  { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
];

const STATIC_MEDIA_DIRS = [
  'meadow',
  'portrait',
  'projects',
  'experience',
  'nexus',
  'logos',
  'skills',
  'avatars',
  'favicon',
] as const;

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Metadata here is static, so always put it in <head> instead of streaming
  // it into <body> for non-bot user agents. Every link-preview client (not
  // just the crawlers Next recognizes) then sees the title, description and
  // share card.
  htmlLimitedBots: /.*/,
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 31536000,
  },
  async headers() {
    return [
      { source: '/:path*', headers: SECURITY_HEADERS },
      ...STATIC_MEDIA_DIRS.map((dir) => ({
        source: `/${dir}/:path*`,
        headers: IMMUTABLE_CACHE_HEADERS,
      })),
    ];
  },
};

export default withNextIntl(nextConfig);
