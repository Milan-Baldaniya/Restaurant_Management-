import path from 'node:path';
import { fileURLToPath } from 'node:url';
import nextConstants from 'next/constants.js';

const { PHASE_DEVELOPMENT_SERVER } = nextConstants;

// Sent with every response. They stop a browser guessing a file's type, leaking full addresses to other sites, using the camera or
// microphone, or letting another site frame these pages (clickjacking). HSTS only means something over HTTPS and is ignored on http://.
const SECURITY_HEADERS = [
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
];

// The guest pages talk to Supabase (menu data) and show photos from its storage, both on this one origin. A `Link: rel=preconnect` header on
// the document response lets the phone open that connection (DNS, TCP, TLS) while the page itself is still downloading. It is sent twice on
// purpose: the data calls are CORS requests (`crossorigin`) and photos are not, and the browser keeps separate connection pools for them.
const SUPABASE_ORIGIN = (() => {
  try {
    return process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin : null;
  } catch {
    return null;
  }
})();
const GUEST_PRECONNECT = SUPABASE_ORIGIN
  ? [{ key: 'Link', value: `<${SUPABASE_ORIGIN}>; rel=preconnect; crossorigin, <${SUPABASE_ORIGIN}>; rel=preconnect` }]
  : [];

/** @type {(phase: string) => import('next').NextConfig} */
const nextConfig = (phase) => ({
  // `npm run dev` writes to .next-dev; `npm run build` and `npm start` use .next. Keeping them apart means a build (or a
  // test run that builds) can never overwrite the files a running dev server is hot-reloading, and a dev server can never
  // leave a half-built .next behind. NEXT_DIST_DIR still overrides both.
  distDir: process.env.NEXT_DIST_DIR || (phase === PHASE_DEVELOPMENT_SERVER ? '.next-dev' : '.next'),
  poweredByHeader: false,
  // Set only when the build runs on Vercel (it sets VERCEL=1): the real-user speed script is mounted only there.
  env: { NEXT_PUBLIC_ON_VERCEL: process.env.VERCEL ? '1' : '' },
  // A stray package-lock.json higher up the disk made Next guess the wrong project root; this pins it to the folder this file is in.
  outputFileTracingRoot: path.dirname(fileURLToPath(import.meta.url)),
  async headers() {
    return [
      { source: '/:path*', headers: SECURITY_HEADERS },
      // The product's own screens are not content for search engines (the home page is): they are never indexed, even when another
      // site links to one.
      ...['/admin/:path*', '/platform/:path*', '/kitchen/:path*', '/r/:path*', '/auth/:path*'].map((source) => ({
        source,
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      })),
      ...(GUEST_PRECONNECT.length > 0 ? [{ source: '/r/:path*', headers: GUEST_PRECONNECT }] : []),
    ];
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'lh3.googleusercontent.com', port: '', pathname: '/**' },
      { protocol: 'https', hostname: 'res.cloudinary.com', port: '', pathname: '/**' },
    ],
  },
});

// Bundle treemap: `ANALYZE=true npm run build` (PowerShell: `$env:ANALYZE='true'; npm run build`) writes <distDir>/analyze/client.html. Without
// ANALYZE=true the analyzer is never imported, so a normal build and Vercel are unaffected (docs/perf/README.md).
const withBundleAnalyzer = process.env.ANALYZE === 'true' ? (await import('@next/bundle-analyzer')).default({ enabled: true }) : (config) => config;

export default (phase) => withBundleAnalyzer(nextConfig(phase));
