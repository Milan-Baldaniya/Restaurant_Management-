import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site';

// One public page: the home page. A restaurant's menu, the kitchen and the back office are the product, not content to be indexed.
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${siteUrl()}/`, changeFrequency: 'monthly', priority: 1 }];
}
