import type { MetadataRoute } from 'next';
import type { Brand, Category, Product } from '@repo/shared';
import { collectPaginatedItems } from './sitemap-pagination.js';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://vinamnailsupply.co.uk';
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api/v1';
const SITEMAP_PAGE_SIZE = 250;
const MAX_SITEMAP_PAGES = 200;

export const revalidate = 3600;

type SitemapEntry = MetadataRoute.Sitemap[number];

interface PaginatedApiResponse<T> {
  data: T[];
  pagination?: {
    total?: number;
    totalPages?: number;
  };
}

interface ApiResponse<T> {
  data?: T;
}

const toAbsoluteUrl = (path: string) => new URL(path, SITE_URL).toString();
const toApiUrl = (path: string) => `${API_URL.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;

const createEntry = (
  path: string,
  options?: Partial<Pick<SitemapEntry, 'lastModified' | 'changeFrequency' | 'priority'>>,
): SitemapEntry => ({
  url: toAbsoluteUrl(path),
  lastModified: options?.lastModified ?? new Date(),
  changeFrequency: options?.changeFrequency ?? 'weekly',
  priority: options?.priority ?? 0.7,
});

const fetchJson = async <T>(path: string): Promise<T | null> => {
  try {
    const response = await fetch(toApiUrl(path), {
      next: { revalidate },
    });

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as T;
  } catch {
    return null;
  }
};

export const fetchAllPaginated = async <T>(
  path: string,
  params: Record<string, string> = {},
): Promise<T[]> => {
  return collectPaginatedItems<T>(async (page) => {
    const query = new URLSearchParams({
      ...params,
      page: String(page),
      limit: String(SITEMAP_PAGE_SIZE),
    });
    const response = await fetchJson<PaginatedApiResponse<T>>(`${path}?${query.toString()}`);

    if (!response) {
      return null;
    }

    return {
      data: response.data,
      totalPages: response.pagination?.totalPages ?? 1,
    };
  }, MAX_SITEMAP_PAGES);
};

const flattenCategories = (categories: Category[] = []): Category[] =>
  categories.flatMap((category) => [category, ...flattenCategories(category.children ?? [])]);

const getProductEntries = async (): Promise<SitemapEntry[]> => {
  const products = await fetchAllPaginated<Product>('/products');

  return products
    .filter((product) => product.slug)
    .map((product) =>
      createEntry(`/product/${product.slug}`, {
        lastModified: product.updated_at ? new Date(product.updated_at) : new Date(),
        changeFrequency: 'weekly',
        priority: 0.8,
      }),
    );
};

const getCategoryEntries = async (): Promise<SitemapEntry[]> => {
  const response = await fetchJson<ApiResponse<Category[]>>('/categories/tree');
  const categories = flattenCategories(response?.data ?? []);

  return categories
    .filter((category) => category.slug && category.is_active)
    .map((category) =>
      createEntry(`/product-category/${category.slug}`, {
        lastModified: category.updated_at ? new Date(category.updated_at) : new Date(),
        changeFrequency: 'weekly',
        priority: category.parent_id ? 0.65 : 0.75,
      }),
    );
};

const getBrandEntries = async (): Promise<SitemapEntry[]> => {
  const brands = await fetchAllPaginated<Brand>('/brand', {
    status: 'ACTIVE',
  });

  return brands
    .filter((brand) => brand.slug && brand.status === 'ACTIVE')
    .map((brand) =>
      createEntry(`/brand/${brand.slug}`, {
        lastModified: brand.updated_at ? new Date(brand.updated_at) : new Date(),
        changeFrequency: 'weekly',
        priority: 0.65,
      }),
    );
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: SitemapEntry[] = [
    createEntry('/', { changeFrequency: 'daily', priority: 1 }),
    createEntry('/shop', { changeFrequency: 'daily', priority: 0.9 }),
    createEntry('/product-category', { changeFrequency: 'daily', priority: 0.9 }),
    createEntry('/brands', { changeFrequency: 'weekly', priority: 0.75 }),
    createEntry('/sale', { changeFrequency: 'daily', priority: 0.8 }),
    createEntry('/new-product', { changeFrequency: 'daily', priority: 0.8 }),
    createEntry('/about', { priority: 0.6 }),
    createEntry('/contact', { priority: 0.6 }),
    createEntry('/faqs', { priority: 0.5 }),
    createEntry('/shipping', { priority: 0.5 }),
    createEntry('/privacy', { changeFrequency: 'monthly', priority: 0.3 }),
    createEntry('/terms', { changeFrequency: 'monthly', priority: 0.3 }),
    createEntry('/cookies', { changeFrequency: 'monthly', priority: 0.3 }),
  ];

  const [categoryEntries, productEntries, brandEntries] = await Promise.all([
    getCategoryEntries(),
    getProductEntries(),
    getBrandEntries(),
  ]);

  return [...staticRoutes, ...categoryEntries, ...productEntries, ...brandEntries];
}
