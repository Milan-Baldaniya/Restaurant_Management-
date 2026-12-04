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

/** @type {(phase: string) => import('next').NextConfig} */
const nextConfig = (phase) => ({
  // `npm run dev` writes to .next-dev; `npm run build` and `npm start` use .next. Keeping them apart means a build (or a
  // test run that builds) can never overwrite the files a running dev server is hot-reloading, and a dev server can never
  // leave a half-built .next behind. NEXT_DIST_DIR still overrides both.
  distDir: process.env.NEXT_DIST_DIR || (phase === PHASE_DEVELOPMENT_SERVER ? '.next-dev' : '.next'),
  poweredByHeader: false,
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
    ];
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'lh3.googleusercontent.com', port: '', pathname: '/**' },
      { protocol: 'https', hostname: 'res.cloudinary.com', port: '', pathname: '/**' },
    ],
  },
});

export default nextConfig;
