import type { MetadataRoute } from 'next';

const siteUrl = 'https://vinamnailsupply.co.uk';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  const routes = ['/', '/shop', '/contact', '/about'];

  return routes.map((path) => ({
    url: `${siteUrl}${path}`,
    lastModified,
    changeFrequency: path === '/' ? 'daily' : 'weekly',
    priority: path === '/' ? 1 : 0.7,
  }));
}
