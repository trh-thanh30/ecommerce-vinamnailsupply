import { createHash } from 'node:crypto';
import { UnprocessableEntityException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { z } from 'zod';

export const PRODUCT_FEED_SORT_FIELDS = [
  'created_at',
  'base_price',
  'sale_price',
  'sold_count',
  'view_count',
] as const;

export type ProductFeedSortField = (typeof PRODUCT_FEED_SORT_FIELDS)[number];
export type ProductFeedSortDirection = 'asc' | 'desc';

const cursorSchema = z.object({
  v: z.literal(1),
  sortBy: z.enum(PRODUCT_FEED_SORT_FIELDS),
  direction: z.enum(['asc', 'desc']),
  value: z.union([z.string(), z.number()]),
  viewCount: z.number().int().nonnegative().optional(),
  id: z.string().min(1),
  queryHash: z.string().min(1),
});

export type ProductFeedCursorV1 = z.infer<typeof cursorSchema>;

const invalidCursor = () => new UnprocessableEntityException('Invalid cursor');

function canonicalize(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(canonicalize);

  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, child]) => [key, canonicalize(child)]),
    );
  }

  return value;
}

export function createProductFeedQueryHash(input: unknown): string {
  return createHash('sha256')
    .update(JSON.stringify(canonicalize(input)))
    .digest('base64url')
    .slice(0, 22);
}

export function encodeProductFeedCursor(cursor: ProductFeedCursorV1): string {
  return Buffer.from(JSON.stringify(cursor)).toString('base64url');
}

export function decodeProductFeedCursor(raw: string): ProductFeedCursorV1 {
  try {
    const decoded: unknown = JSON.parse(
      Buffer.from(raw, 'base64url').toString('utf8'),
    );
    const parsed = cursorSchema.parse(decoded);
    const expectsNumber =
      parsed.sortBy === 'sold_count' || parsed.sortBy === 'view_count';

    if (expectsNumber !== (typeof parsed.value === 'number')) {
      throw invalidCursor();
    }
    if (parsed.sortBy === 'sold_count' && parsed.viewCount === undefined) {
      throw invalidCursor();
    }
    if (
      parsed.sortBy === 'created_at' &&
      Number.isNaN(Date.parse(String(parsed.value)))
    ) {
      throw invalidCursor();
    }

    return parsed;
  } catch {
    throw invalidCursor();
  }
}

export function buildProductFeedContinuation(
  cursor: ProductFeedCursorV1,
): Prisma.ProductWhereInput {
  const comparison = cursor.direction === 'desc' ? 'lt' : 'gt';
  const value =
    cursor.sortBy === 'created_at'
      ? new Date(String(cursor.value))
      : cursor.value;

  if (cursor.sortBy === 'sold_count') {
    return {
      OR: [
        { sold_count: { [comparison]: value } },
        {
          AND: [
            { sold_count: value },
            { view_count: { [comparison]: cursor.viewCount } },
          ],
        },
        {
          AND: [
            { sold_count: value },
            { view_count: cursor.viewCount },
            { id: { [comparison]: cursor.id } },
          ],
        },
      ],
    };
  }

  return {
    OR: [
      { [cursor.sortBy]: { [comparison]: value } },
      {
        AND: [{ [cursor.sortBy]: value }, { id: { [comparison]: cursor.id } }],
      },
    ],
  };
}
