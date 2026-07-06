import { InternalServerErrorException } from '@nestjs/common';
import { ImportSession as PrismaImportSession, Prisma } from '@prisma/client';
import { z } from 'zod';
import { ProductImportSession } from '../types/product-import.types';

const issueSchema = z.object({
  level: z.enum(['error', 'warning']),
  code: z.string(),
  message: z.string(),
  field: z.string().optional(),
  row: z.number().optional(),
});

const columnMappingSchema = z
  .object({
    product_key: z.string().optional(),
    name: z.string().optional(),
    slug: z.string().optional(),
    sku: z.string().optional(),
    barcode: z.string().optional(),
    brand_name: z.string().optional(),
    category_path: z.string().optional(),
    description: z.string().optional(),
    short_desc: z.string().optional(),
    base_price: z.string().optional(),
    sale_price: z.string().optional(),
    wholesale_price: z.string().optional(),
    cost_price: z.string().optional(),
    quantity: z.string().optional(),
    weight: z.string().optional(),
    is_physical: z.string().optional(),
    length: z.string().optional(),
    width: z.string().optional(),
    height: z.string().optional(),
    parcel_type: z.string().optional(),
    is_liquid: z.string().optional(),
    is_big_size: z.string().optional(),
    is_flammable: z.string().optional(),
    no_free_shipping: z.string().optional(),
    status: z.string().optional(),
    is_featured: z.string().optional(),
    is_tracking: z.string().optional(),
    min_quantity: z.string().optional(),
    warehouse_loc: z.string().optional(),
    main_image: z.string().optional(),
    gallery_images: z.string().optional(),
    tags: z.string().optional(),
    variant_key: z.string().optional(),
    variant_name: z.string().optional(),
    variant_sku: z.string().optional(),
    variant_price: z.string().optional(),
    option1_name: z.string().optional(),
    option1_value: z.string().optional(),
    option2_name: z.string().optional(),
    option2_value: z.string().optional(),
    option3_name: z.string().optional(),
    option3_value: z.string().optional(),
  })
  .partial();

const rawRowSchema = z.object({
  row_number: z.number(),
  values: z.record(z.string(), z.string()),
});

const variantDraftSchema = z.object({
  key: z.string(),
  row_number: z.number(),
  name: z.string(),
  sku: z.string().optional(),
  barcode: z.string().optional(),
  price: z.number().optional(),
  wholesale_price: z.number().optional(),
  cost_price: z.number().optional(),
  weight: z.number().optional(),
  length: z.number().optional(),
  width: z.number().optional(),
  height: z.number().optional(),
  attributes: z.record(z.string(), z.string()),
  image_url: z.string().optional(),
  quantity: z.number().optional(),
  min_quantity: z.number().optional(),
  is_tracking: z.boolean().optional(),
  is_active: z.boolean(),
});

const productDraftSchema = z.object({
  name: z.string(),
  slug: z.string().optional(),
  sku: z.string().optional(),
  barcode: z.string().optional(),
  brand_id: z.string().optional(),
  brand_name: z.string().optional(),
  category_id: z.string().optional(),
  category_path: z.string().optional(),
  description: z.string().optional(),
  short_desc: z.string().optional(),
  base_price: z.number().optional(),
  sale_price: z.number().optional(),
  wholesale_price: z.number().optional(),
  cost_price: z.number().optional(),
  quantity: z.number().optional(),
  weight: z.number().optional(),
  is_physical: z.boolean().optional(),
  length: z.number().optional(),
  width: z.number().optional(),
  height: z.number().optional(),
  parcel_type: z.enum(['LETTER', 'LARGE_LETTER', 'SMALL_PARCEL']).optional(),
  is_liquid: z.boolean().optional(),
  is_big_size: z.boolean().optional(),
  is_flammable: z.boolean().optional(),
  no_free_shipping: z.boolean().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'DRAFT', 'ARCHIVED']).optional(),
  is_featured: z.boolean().optional(),
  is_tracking: z.boolean().optional(),
  min_quantity: z.number().optional(),
  warehouse_loc: z.string().optional(),
  images: z.array(z.string()),
  tag_ids: z.array(z.string()).optional(),
  tags: z.array(z.string()),
});

const draftItemSchema = z.object({
  key: z.string(),
  row_numbers: z.array(z.number()),
  selected: z.boolean(),
  manually_edited: z.boolean().optional(),
  resolved_error: z.boolean().optional(),
  status: z.enum(['valid', 'warning', 'error']),
  product: productDraftSchema,
  variants: z.array(variantDraftSchema),
  errors: z.array(issueSchema),
  warnings: z.array(issueSchema),
});

const summarySchema = z.object({
  total_rows: z.number(),
  total_products: z.number(),
  selected_products: z.number(),
  valid_products: z.number(),
  warning_products: z.number(),
  error_products: z.number(),
});

const commitOptionsSchema = z.object({
  selected_item_keys: z.array(z.string()),
  mode: z.enum(['create_only', 'upsert', 'skip_existing']),
  create_missing_brand: z.boolean(),
  create_missing_category: z.boolean(),
  replace_catalog: z.boolean().optional(),
  default_tax_category_id: z.string().optional(),
  commit_started_at: z.string().optional(),
});

const commitResultSchema = z.object({
  created: z.number(),
  updated: z.number(),
  skipped: z.number(),
  failed: z.number(),
  archived: z.number(),
  issues: z.array(issueSchema),
});

const sessionJsonSchema = z.object({
  status: z.enum([
    'queued',
    'processing',
    'ready',
    'committing',
    'cancelled',
    'failed',
    'committed',
  ]),
  headers: z.array(z.string()),
  mapping: columnMappingSchema,
  rows: z.array(rawRowSchema),
  items: z.array(draftItemSchema),
  summary: summarySchema,
  commit_options: commitOptionsSchema.optional(),
  commit_result: commitResultSchema.optional(),
});

export function toProductImportSession(
  record: PrismaImportSession,
): ProductImportSession {
  const parsed = sessionJsonSchema.safeParse({
    status: record.status,
    headers: record.headers,
    mapping: record.mapping,
    rows: record.rows,
    items: record.items,
    summary: record.summary,
    commit_options: record.commit_options ?? undefined,
    commit_result: record.commit_result ?? undefined,
  });

  if (!parsed.success) {
    throw new InternalServerErrorException(
      'Invalid product import session data',
    );
  }

  return {
    id: record.id,
    file_name: record.file_name,
    raw_file_name: record.raw_file_name,
    status: parsed.data.status,
    progress: record.progress,
    error: record.error || undefined,
    headers: parsed.data.headers,
    mapping: parsed.data.mapping,
    rows: parsed.data.rows,
    items: parsed.data.items,
    summary: parsed.data.summary,
    commit_options: parsed.data.commit_options,
    commit_result: parsed.data.commit_result,
    commit_started_at: parsed.data.commit_options?.commit_started_at,
    created_at: record.created_at.toISOString(),
    updated_at: record.updated_at.toISOString(),
  };
}

export function toProductImportSessionPersistence(
  session: ProductImportSession,
): Prisma.ImportSessionUpsertArgs['create'] {
  return {
    id: session.id,
    type: 'product',
    file_name: session.file_name,
    raw_file_name: session.raw_file_name,
    status: session.status,
    progress: session.progress,
    error: session.error || null,
    headers: toJsonInput(session.headers),
    mapping: toJsonInput(session.mapping),
    rows: toJsonInput(session.rows),
    items: toJsonInput(session.items),
    summary: toJsonInput(session.summary),
    commit_options: session.commit_options
      ? toJsonInput(session.commit_options)
      : Prisma.DbNull,
    commit_result: session.commit_result
      ? toJsonInput(session.commit_result)
      : Prisma.DbNull,
  };
}

function toJsonInput(value: unknown): Prisma.InputJsonValue {
  const normalized = removeUndefined(value);
  return JSON.parse(JSON.stringify(normalized)) as Prisma.InputJsonValue;
}

function removeUndefined(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(removeUndefined);
  }

  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, entryValue]) => entryValue !== undefined)
        .map(([key, entryValue]) => [key, removeUndefined(entryValue)]),
    );
  }

  return value;
}
