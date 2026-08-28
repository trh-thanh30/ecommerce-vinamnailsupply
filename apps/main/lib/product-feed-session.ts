import { z } from 'zod';

const filtersSchema = z.object({
  minPrice: z.number().nullable(),
  maxPrice: z.number().nullable(),
  inStockOnly: z.boolean(),
  isFeatured: z.boolean(),
  brandId: z.string().nullable(),
  categoryId: z.string().nullable(),
});

const productFeedSessionSchema = z.object({
  version: z.literal(1),
  filters: filtersSchema,
  selectedBrand: z.string().nullable(),
  sortValue: z.string().min(1),
  itemsPerPage: z.number().int().min(1).max(50),
  loadedPageCount: z.number().int().min(1),
  scrollY: z.number().finite().min(0),
});

export type ProductFeedSessionV1 = z.infer<typeof productFeedSessionSchema>;

export function parseProductFeedSession(raw: string | null): ProductFeedSessionV1 | null {
  if (!raw) return null;

  try {
    const parsed: unknown = JSON.parse(raw);
    const result = productFeedSessionSchema.safeParse(parsed);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export function serializeProductFeedSession(state: ProductFeedSessionV1): string {
  return JSON.stringify(productFeedSessionSchema.parse(state));
}

export function readProductFeedSession(key: string): ProductFeedSessionV1 | null {
  if (typeof window === 'undefined') return null;

  const raw = window.sessionStorage.getItem(key);
  const parsed = parseProductFeedSession(raw);
  if (raw && !parsed) window.sessionStorage.removeItem(key);
  return parsed;
}

export function writeProductFeedSession(key: string, state: ProductFeedSessionV1) {
  if (typeof window === 'undefined') return;
  window.sessionStorage.setItem(key, serializeProductFeedSession(state));
}

export function clearProductFeedSession(key: string) {
  if (typeof window === 'undefined') return;
  window.sessionStorage.removeItem(key);
}
