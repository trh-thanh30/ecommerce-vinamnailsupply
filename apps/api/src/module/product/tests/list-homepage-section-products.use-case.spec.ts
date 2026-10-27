import type { HomepageProductSection } from '@repo/shared/core';
import { ListHomepageSectionProductsUseCase } from '../use-cases/list-homepage-section-products.use-case';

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
  selected_product_ids: [],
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

describe('ListHomepageSectionProductsUseCase', () => {
  const repository = {
    findAllDescendantCategoryIds: jest.fn(),
    findHomepageProducts: jest.fn(),
  };
  const useCase = new ListHomepageSectionProductsUseCase(repository as never);

  beforeEach(() => jest.clearAllMocks());

  it('does not query products for an empty manual section', async () => {
    await expect(useCase.execute(section())).resolves.toEqual([]);
    expect(repository.findHomepageProducts).not.toHaveBeenCalled();
  });

  it('preserves the configured manual product order', async () => {
    repository.findHomepageProducts.mockResolvedValue([
      product('product-2'),
      product('product-1'),
    ]);

    const result = await useCase.execute(
      section({ selected_product_ids: ['product-1', 'product-2'] }),
    );

    expect(result.map(({ id }) => id)).toEqual(['product-1', 'product-2']);
  });

  it('expands category descendants and applies best-seller ordering', async () => {
    repository.findAllDescendantCategoryIds.mockResolvedValue([
      'category-parent',
      'category-child',
    ]);
    repository.findHomepageProducts.mockResolvedValue([]);

    await useCase.execute(
      section({
        selection_mode: 'CATEGORY',
        category_id: 'category-parent',
        category_sort: 'BEST_SELLERS',
      }),
    );

    expect(repository.findHomepageProducts).toHaveBeenCalledWith({
      where: {
        is_deleted: false,
        status: 'ACTIVE',
        category_id: { in: ['category-parent', 'category-child'] },
      },
      take: 20,
      orderBy: [{ sold_count: 'desc' }, { view_count: 'desc' }, { id: 'desc' }],
    });
  });
});
