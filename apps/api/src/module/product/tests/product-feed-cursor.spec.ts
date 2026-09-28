import { UnprocessableEntityException } from '@nestjs/common';
import {
  buildProductFeedContinuation,
  createProductFeedQueryHash,
  decodeProductFeedCursor,
  encodeProductFeedCursor,
  type ProductFeedCursorV1,
} from '../use-cases/product-feed-cursor';

describe('product feed cursor', () => {
  const cursor: ProductFeedCursorV1 = {
    v: 1,
    sortBy: 'created_at',
    direction: 'desc',
    value: '2026-08-20T10:00:00.000Z',
    id: 'product-123',
    queryHash: 'abc123',
  };

  it('round-trips an opaque Base64URL cursor', () => {
    const encoded = encodeProductFeedCursor(cursor);

    expect(encoded).not.toContain('{');
    expect(decodeProductFeedCursor(encoded)).toEqual(cursor);
  });

  it('rejects malformed and unsupported cursors', () => {
    expect(() => decodeProductFeedCursor('not-json')).toThrow(
      UnprocessableEntityException,
    );

    const unsupported = Buffer.from(
      JSON.stringify({ ...cursor, v: 2 }),
    ).toString('base64url');
    expect(() => decodeProductFeedCursor(unsupported)).toThrow(
      'Invalid cursor',
    );
  });

  it('rejects values that do not match the sort field type', () => {
    const invalidViewCount = Buffer.from(
      JSON.stringify({ ...cursor, sortBy: 'view_count', value: '12' }),
    ).toString('base64url');
    const invalidDate = Buffer.from(
      JSON.stringify({ ...cursor, value: 'not-a-date' }),
    ).toString('base64url');

    expect(() => decodeProductFeedCursor(invalidViewCount)).toThrow(
      'Invalid cursor',
    );
    expect(() => decodeProductFeedCursor(invalidDate)).toThrow(
      'Invalid cursor',
    );
  });

  it('supports a numeric sold count cursor for best-seller feeds', () => {
    const soldCountCursor: ProductFeedCursorV1 = {
      ...cursor,
      sortBy: 'sold_count',
      value: 24,
      viewCount: 120,
    };

    expect(
      decodeProductFeedCursor(encodeProductFeedCursor(soldCountCursor)),
    ).toEqual(soldCountCursor);
  });

  it('builds a best-seller continuation using view count as the tie-breaker', () => {
    const soldCountCursor: ProductFeedCursorV1 = {
      ...cursor,
      sortBy: 'sold_count',
      value: 24,
      viewCount: 120,
    };

    expect(buildProductFeedContinuation(soldCountCursor)).toEqual({
      OR: [
        { sold_count: { lt: 24 } },
        {
          AND: [{ sold_count: 24 }, { view_count: { lt: 120 } }],
        },
        {
          AND: [
            { sold_count: 24 },
            { view_count: 120 },
            { id: { lt: cursor.id } },
          ],
        },
      ],
    });
  });

  it('hashes canonical query objects independently of key order', () => {
    const first = createProductFeedQueryHash({
      where: { a: 1, b: 2 },
      sortBy: 'created_at',
      direction: 'desc',
    });
    const second = createProductFeedQueryHash({
      direction: 'desc',
      sortBy: 'created_at',
      where: { b: 2, a: 1 },
    });

    expect(first).toBe(second);
  });

  it('builds a descending continuation with an id tie-breaker', () => {
    expect(buildProductFeedContinuation(cursor)).toEqual({
      OR: [
        { created_at: { lt: new Date(cursor.value) } },
        {
          AND: [
            { created_at: new Date(cursor.value) },
            { id: { lt: cursor.id } },
          ],
        },
      ],
    });
  });

  it('builds an ascending decimal continuation', () => {
    const priceCursor: ProductFeedCursorV1 = {
      ...cursor,
      sortBy: 'base_price',
      direction: 'asc',
      value: '19.95',
    };

    expect(buildProductFeedContinuation(priceCursor)).toEqual({
      OR: [
        { base_price: { gt: '19.95' } },
        {
          AND: [{ base_price: '19.95' }, { id: { gt: cursor.id } }],
        },
      ],
    });
  });
});
