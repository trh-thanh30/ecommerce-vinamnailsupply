import { Prisma } from '@prisma/client';
import {
  toProductImportSession,
  toProductImportSessionPersistence,
} from '../session/product-import-session.persistence';
import { ProductImportSession } from '../types/product-import.types';

function session(
  overrides: Partial<ProductImportSession> = {},
): ProductImportSession {
  return {
    id: 'session-id',
    file_name: 'products.xlsx',
    raw_file_name: 'raw-products.xlsx',
    status: 'ready',
    progress: 100,
    headers: ['Name', 'SKU', 'Base price'],
    mapping: { name: 'Name', sku: 'SKU', base_price: 'Base price' },
    rows: [{ row_number: 2, values: { Name: 'Product 1', SKU: 'SKU-1' } }],
    items: [
      {
        key: 'item-1',
        row_numbers: [2],
        selected: true,
        status: 'valid',
        product: {
          name: 'Product 1',
          sku: 'SKU-1',
          base_price: 10,
          images: [],
          tags: [],
        },
        variants: [
          {
            key: 'variant-1',
            row_number: 2,
            name: 'Default',
            sku: 'SKU-1-DEFAULT',
            attributes: { Size: 'Default' },
            is_active: true,
          },
        ],
        errors: [],
        warnings: [],
      },
    ],
    summary: {
      total_rows: 1,
      total_products: 1,
      selected_products: 1,
      valid_products: 1,
      warning_products: 0,
      error_products: 0,
    },
    created_at: '2026-06-04T00:00:00.000Z',
    updated_at: '2026-06-04T00:00:00.000Z',
    ...overrides,
  };
}

function record(overrides: Record<string, unknown> = {}) {
  const base = session();
  return {
    id: base.id,
    file_name: base.file_name,
    raw_file_name: base.raw_file_name,
    status: base.status,
    progress: base.progress,
    error: null,
    headers: base.headers as Prisma.JsonValue,
    mapping: base.mapping as Prisma.JsonValue,
    rows: base.rows as Prisma.JsonValue,
    items: base.items as Prisma.JsonValue,
    summary: base.summary as Prisma.JsonValue,
    commit_options: null,
    commit_result: null,
    created_at: new Date(base.created_at),
    updated_at: new Date(base.updated_at),
    ...overrides,
  };
}

describe('product import session persistence mapper', () => {
  it('decodes a stored import session JSON record into the domain session', () => {
    expect(toProductImportSession(record())).toEqual(session());
  });

  it('decodes null optional commit JSON fields as undefined', () => {
    const decoded = toProductImportSession(
      record({
        commit_options: null,
        commit_result: null,
      }),
    );

    expect(decoded.commit_options).toBeUndefined();
    expect(decoded.commit_result).toBeUndefined();
  });

  it('exposes commit start time from stored commit options', () => {
    const decoded = toProductImportSession(
      record({
        commit_options: {
          selected_item_keys: ['item-1'],
          mode: 'upsert',
          create_missing_brand: true,
          create_missing_category: true,
          replace_catalog: false,
          commit_started_at: '2026-06-04T10:00:00.000Z',
        },
      }),
    );

    expect(decoded.commit_started_at).toBe('2026-06-04T10:00:00.000Z');
  });

  it('rejects corrupted stored JSON instead of returning an invalid session', () => {
    expect(() =>
      toProductImportSession(
        record({
          items: [
            { key: 'item-1', product: { name: 'Missing required fields' } },
          ],
        }),
      ),
    ).toThrow('Invalid product import session data');
  });

  it('encodes a domain session for Prisma without undefined JSON object values', () => {
    const encoded = toProductImportSessionPersistence(
      session({
        mapping: {
          name: 'Name',
          sku: undefined,
        },
      }),
    );

    expect(encoded.mapping).toEqual({ name: 'Name' });
    expect(encoded.commit_options).toBe(Prisma.DbNull);
    expect(encoded.commit_result).toBe(Prisma.DbNull);
  });
});
