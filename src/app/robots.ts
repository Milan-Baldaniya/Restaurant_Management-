import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site';

// The home page is for search engines; the product's own screens (and the API) are not. The screens also send `X-Robots-Tag: noindex`
// (next.config.mjs), which covers a link found somewhere else.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/auth/'] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
