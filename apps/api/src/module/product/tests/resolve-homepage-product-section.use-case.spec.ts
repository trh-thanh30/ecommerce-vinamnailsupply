import type { HomepageProductSection } from '@repo/shared/core';
import { ResolveHomepageProductSectionUseCase } from '../use-cases/resolve-homepage-product-section.use-case';

const section = (
  overrides: Partial<HomepageProductSection> = {},
): HomepageProductSection => ({
  id: '00000000-0000-4000-8000-000000000001',
  key: 'featured',
  title: 'Featured',
  selection_mode: 'MANUAL',
  fallback_strategy: 'NONE',
  category_id: null,
  category_sort: 'LATEST',
  include_descendants: true,
  product_limit: 20,
  is_active: true,
  position: 0,
  pinned_product_ids: [],
  excluded_product_ids: [],
  created_at: '',
  updated_at: '',
  ...overrides,
});

const product = (id: string) => ({
  id,
  base_price: 10,
  sale_price: null,
  wholesale_price: null,
  variants: [],
});

describe('ResolveHomepageProductSectionUseCase', () => {
  const repository = {
    findAllDescendantCategoryIds: jest.fn(),
    findHomepageProducts: jest.fn(),
  };
  const useCase = new ResolveHomepageProductSectionUseCase(repository as never);

  beforeEach(() => jest.clearAllMocks());

  it('returns an empty manual section without querying products', async () => {
    await expect(useCase.execute(section())).resolves.toEqual({
      source: {
        mode: 'MANUAL',
        fallback_strategy: 'NONE',
        category_id: null,
        category_name: null,
        category_sort: 'LATEST',
        include_descendants: true,
      },
      counts: { pinned: 0, automatic: 0, total: 0, limit: 20 },
      unavailable_pinned_product_ids: [],
      items: [],
    });
    expect(repository.findHomepageProducts).not.toHaveBeenCalled();
  });

  it('preserves pinned order and does not append automatic products in manual mode', async () => {
    repository.findHomepageProducts.mockResolvedValue([
      product('product-2'),
      product('product-1'),
    ]);

    const result = await useCase.execute(
      section({ pinned_product_ids: ['product-1', 'product-2'] }),
    );

    expect(result.items.map(({ product: item }) => item.id)).toEqual([
      'product-1',
      'product-2',
    ]);
    expect(result.items.map(({ origin }) => origin)).toEqual([
      'PINNED',
      'PINNED',
    ]);
    expect(result.counts).toEqual({
      pinned: 2,
      automatic: 0,
      total: 2,
      limit: 20,
    });
    expect(repository.findHomepageProducts).toHaveBeenCalledTimes(1);
  });

  it('places pinned products first and fills remaining slots from the algorithm', async () => {
    repository.findHomepageProducts
      .mockResolvedValueOnce([product('pinned-1')])
      .mockResolvedValueOnce([product('automatic-1'), product('automatic-2')]);

    const result = await useCase.execute(
      section({
        selection_mode: 'DEFAULT_ALGORITHM',
        fallback_strategy: 'BEST_SELLERS',
        product_limit: 3,
        pinned_product_ids: ['pinned-1'],
      }),
    );

    expect(result.items.map(({ product: item }) => item.id)).toEqual([
      'pinned-1',
      'automatic-1',
      'automatic-2',
    ]);
    expect(result.items.map(({ origin }) => origin)).toEqual([
      'PINNED',
      'ALGORITHM',
      'ALGORITHM',
    ]);
    expect(repository.findHomepageProducts).toHaveBeenLastCalledWith({
      where: {
        is_deleted: false,
        status: 'ACTIVE',
        id: { notIn: ['pinned-1'] },
      },
      take: 2,
      orderBy: [{ sold_count: 'desc' }, { view_count: 'desc' }, { id: 'desc' }],
    });
  });

  it('skips excluded products while filling the automatic slots', async () => {
    repository.findHomepageProducts.mockResolvedValue([
      product('automatic-1'),
      product('automatic-2'),
    ]);

    const result = await useCase.execute(
      section({
        selection_mode: 'DEFAULT_ALGORITHM',
        fallback_strategy: 'MOST_VIEWED',
        product_limit: 2,
        excluded_product_ids: ['excluded-1'],
      }),
    );

    expect(result.items.map(({ product: item }) => item.id)).toEqual([
      'automatic-1',
      'automatic-2',
    ]);
    expect(repository.findHomepageProducts).toHaveBeenCalledWith({
      where: {
        is_deleted: false,
        status: 'ACTIVE',
        id: { notIn: ['excluded-1'] },
      },
      take: 2,
      orderBy: [{ view_count: 'desc' }, { id: 'desc' }],
    });
  });

  it('expands category descendants and fills only the remaining slots', async () => {
    repository.findHomepageProducts
      .mockResolvedValueOnce([product('pinned-1')])
      .mockResolvedValueOnce([product('category-1')]);
    repository.findAllDescendantCategoryIds.mockResolvedValue([
      'category-parent',
      'category-child',
    ]);

    const result = await useCase.execute(
      section({
        selection_mode: 'CATEGORY',
        category_id: 'category-parent',
        category_sort: 'MOST_VIEWED',
        product_limit: 2,
        pinned_product_ids: ['pinned-1'],
      }),
    );

    expect(result.items.map(({ origin }) => origin)).toEqual([
      'PINNED',
      'CATEGORY',
    ]);
    expect(repository.findHomepageProducts).toHaveBeenLastCalledWith({
      where: {
        is_deleted: false,
        status: 'ACTIVE',
        id: { notIn: ['pinned-1'] },
        category_id: { in: ['category-parent', 'category-child'] },
      },
      take: 1,
      orderBy: [{ view_count: 'desc' }, { id: 'desc' }],
    });
  });

  it('reports unavailable pinned products and lets automatic products fill their slots', async () => {
    repository.findHomepageProducts
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([product('automatic-1'), product('automatic-2')]);

    const result = await useCase.execute(
      section({
        selection_mode: 'DEFAULT_ALGORITHM',
        fallback_strategy: 'LATEST_PRODUCTS',
        product_limit: 2,
        pinned_product_ids: ['inactive-product'],
      }),
    );

    expect(result.unavailable_pinned_product_ids).toEqual(['inactive-product']);
    expect(result.counts).toEqual({
      pinned: 0,
      automatic: 2,
      total: 2,
      limit: 2,
    });
  });
});
