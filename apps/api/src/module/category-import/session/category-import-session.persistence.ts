import { InternalServerErrorException } from '@nestjs/common';
import { ImportSession as PrismaImportSession, Prisma } from '@prisma/client';
import { z } from 'zod';
import { CategoryImportSession } from '../types';

const issueSchema = z.object({
  level: z.enum(['error', 'warning']),
  code: z.string(),
  message: z.string(),
  field: z.string().optional(),
  row: z.number().optional(),
});

const rawRowSchema = z.object({
  row_number: z.number(),
  values: z.record(z.string(), z.string()),
});

const mappingSchema = z
  .object({
    category_key: z.string().optional(),
    name: z.string().optional(),
    slug: z.string().optional(),
    parent_path: z.string().optional(),
    full_path: z.string().optional(),
    description: z.string().optional(),
    image_url: z.string().optional(),
    sort_order: z.string().optional(),
    is_active: z.string().optional(),
  })
  .partial();

const draftSchema = z.object({
  name: z.string(),
  slug: z.string().optional(),
  parent_path: z.string().optional(),
  full_path: z.string().optional(),
  description: z.string().optional(),
  image_url: z.string().optional(),
  sort_order: z.number().optional(),
  is_active: z.boolean().optional(),
});

const itemSchema = z.object({
  key: z.string(),
  row_number: z.number(),
  selected: z.boolean(),
  status: z.enum(['valid', 'warning', 'error']),
  category: draftSchema,
  errors: z.array(issueSchema),
  warnings: z.array(issueSchema),
});

const summarySchema = z.object({
  total_rows: z.number(),
  total_categories: z.number(),
  selected_categories: z.number(),
  valid_categories: z.number(),
  warning_categories: z.number(),
  error_categories: z.number(),
});

const commitOptionsSchema = z.object({
  selected_item_keys: z.array(z.string()),
  mode: z.enum(['create_only', 'upsert', 'skip_existing']),
  create_missing_parents: z.boolean(),
});

const commitResultSchema = z.object({
  created: z.number(),
  updated: z.number(),
  skipped: z.number(),
  failed: z.number(),
  issues: z.array(issueSchema),
});

const sessionJsonSchema = z.object({
  status: z.enum([
    'processing',
    'ready',
    'failed',
    'committed',
    'committing',
    'queued',
    'cancelled',
  ]),
  headers: z.array(z.string()),
  mapping: mappingSchema,
  rows: z.array(rawRowSchema),
  items: z.array(itemSchema),
  summary: summarySchema,
  commit_options: commitOptionsSchema.optional(),
  commit_result: commitResultSchema.optional(),
});

export function toCategoryImportSession(
  record: PrismaImportSession,
): CategoryImportSession {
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
      'Invalid category import session data',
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
    created_at: record.created_at.toISOString(),
    updated_at: record.updated_at.toISOString(),
  };
}

export function toCategoryImportSessionPersistence(
  session: CategoryImportSession,
): Prisma.ImportSessionUpsertArgs['create'] {
  return {
    id: session.id,
    type: 'category',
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
  return JSON.parse(
    JSON.stringify(removeUndefined(value)),
  ) as Prisma.InputJsonValue;
}

function removeUndefined(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(removeUndefined);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, entryValue]) => entryValue !== undefined)
        .map(([key, entryValue]) => [key, removeUndefined(entryValue)]),
    );
  }
  return value;
}
