import type { MetadataRoute } from 'next';

// Nothing to list until the home page has content again (docs/09-website.md). A restaurant's menu, the kitchen and the back office are
// the product, not content to be indexed.
export default function sitemap(): MetadataRoute.Sitemap {
  return [];
}
