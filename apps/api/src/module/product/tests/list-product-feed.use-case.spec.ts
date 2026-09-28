import { product_status } from '@prisma/client';
import {
  createProductFeedQueryHash,
  decodeProductFeedCursor,
  encodeProductFeedCursor,
} from '../use-cases/product-feed-cursor';
import { ListProductFeedUseCase } from '../use-cases/list-product-feed.use-case';

const product = (id: string, createdAt: string) => ({
  id,
  name: id,
  created_at: new Date(`${createdAt}T00:00:00.000Z`),
  base_price: 100,
  sale_price: null,
  wholesale_price: null,
  sold_count: 0,
  view_count: 0,
  variants: [],
});

describe('ListProductFeedUseCase', () => {
  const makeUseCase = () => {
    const repository = {
      findAllDescendantCategoryIds: jest.fn(),
      listFeed: jest.fn(),
      aggregatePriceRange: jest.fn(),
    };

    return {
      repository,
      useCase: new ListProductFeedUseCase(repository as never),
    };
  };

  it('requests limit plus one and emits a cursor from the last returned row', async () => {
    const { repository, useCase } = makeUseCase();
    repository.listFeed.mockResolvedValueOnce([
      [
        product('p3', '2026-08-03'),
        product('p2', '2026-08-02'),
        product('p1', '2026-08-01'),
      ],
      8,
    ]);
    repository.aggregatePriceRange.mockResolvedValueOnce({
      _max: { base_price: 200 },
    });

    const result = await useCase.execute(
      { where: {}, take: 2 },
      { sortBy: 'created_at', direction: 'desc' },
    );

    expect(repository.listFeed).toHaveBeenCalledWith({
      where: {
        is_deleted: false,
        status: product_status.ACTIVE,
      },
      continuation: undefined,
      take: 3,
      orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
    });
    expect(result.data.map(({ id }) => id)).toEqual(['p3', 'p2']);
    expect(result.pagination).toMatchObject({
      total: 8,
      limit: 2,
      hasNextPage: true,
    });

    const nextCursor = decodeProductFeedCursor(result.pagination.nextCursor!);
    expect(nextCursor).toMatchObject({
      sortBy: 'created_at',
      direction: 'desc',
      value: '2026-08-02T00:00:00.000Z',
      id: 'p2',
    });
  });

  it('returns a null cursor on the final page', async () => {
    const { repository, useCase } = makeUseCase();
    repository.listFeed.mockResolvedValueOnce([
      [product('p1', '2026-08-01')],
      1,
    ]);
    repository.aggregatePriceRange.mockResolvedValueOnce({
      _max: { base_price: 100 },
    });

    const result = await useCase.execute(
      { where: {}, take: 15 },
      { sortBy: 'created_at', direction: 'desc' },
    );

    expect(result.pagination).toMatchObject({
      hasNextPage: false,
      nextCursor: null,
    });
  });

  it('sorts best-seller feeds by sold count, then view count', async () => {
    const { repository, useCase } = makeUseCase();
    repository.listFeed.mockResolvedValueOnce([
      [
        {
          ...product('p2', '2026-08-02'),
          sold_count: 24,
          view_count: 120,
        },
        { ...product('p1', '2026-08-01'), sold_count: 18 },
      ],
      2,
    ]);
    repository.aggregatePriceRange.mockResolvedValueOnce({
      _max: { base_price: 100 },
    });

    const result = await useCase.execute(
      { where: {}, take: 1 },
      { sortBy: 'sold_count', direction: 'desc' },
    );

    expect(repository.listFeed).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: [
          { sold_count: 'desc' },
          { view_count: 'desc' },
          { id: 'desc' },
        ],
      }),
    );
    expect(
      decodeProductFeedCursor(result.pagination.nextCursor!),
    ).toMatchObject({
      sortBy: 'sold_count',
      value: 24,
      viewCount: 120,
      id: 'p2',
    });
  });

  it('rejects a cursor whose hash does not match the effective query', async () => {
    const { repository, useCase } = makeUseCase();
    const cursor = encodeProductFeedCursor({
      v: 1,
      sortBy: 'created_at',
      direction: 'desc',
      value: '2026-08-02T00:00:00.000Z',
      id: 'p2',
      queryHash: 'wrong-query',
    });

    await expect(
      useCase.execute(
        { where: {}, take: 15 },
        { sortBy: 'created_at', direction: 'desc', cursor },
      ),
    ).rejects.toThrow('Invalid cursor');
    expect(repository.listFeed).not.toHaveBeenCalled();
  });

  it('continues from a valid cursor without looking up its source product', async () => {
    const { repository, useCase } = makeUseCase();
    const where = {
      is_deleted: false,
      status: product_status.ACTIVE,
    };
    const queryHash = createProductFeedQueryHash({
      where,
      sortBy: 'created_at',
      direction: 'desc',
    });
    const cursor = encodeProductFeedCursor({
      v: 1,
      sortBy: 'created_at',
      direction: 'desc',
      value: '2026-08-02T00:00:00.000Z',
      id: 'deleted-product',
      queryHash,
    });
    repository.listFeed.mockResolvedValueOnce([[], 8]);
    repository.aggregatePriceRange.mockResolvedValueOnce({
      _max: { base_price: 200 },
    });

    await useCase.execute(
      { where: {}, take: 15 },
      { sortBy: 'created_at', direction: 'desc', cursor },
    );

    expect(repository.listFeed).toHaveBeenCalledWith(
      expect.objectContaining({
        continuation: {
          OR: [
            { created_at: { lt: new Date('2026-08-02T00:00:00.000Z') } },
            {
              AND: [
                { created_at: new Date('2026-08-02T00:00:00.000Z') },
                { id: { lt: 'deleted-product' } },
              ],
            },
          ],
        },
      }),
    );
  });
});
