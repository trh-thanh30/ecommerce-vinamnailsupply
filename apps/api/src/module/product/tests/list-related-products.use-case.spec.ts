import { NotFoundError } from 'app/common/response';
import { ListRelatedProductsUseCase } from '../use-cases/list-related-products.use-case';

function buildProduct(id: string, categoryId: string) {
  return {
    id,
    category_id: categoryId,
    base_price: 10,
    sale_price: null,
    wholesale_price: null,
    variants: [],
  };
}

function buildRepository() {
  return {
    findRelatedProductSource: jest.fn().mockResolvedValue({
      id: 'current-product',
      category_id: 'current-category',
    }),
    findActiveCategoryRelations: jest.fn().mockResolvedValue([
      { id: 'parent', parent_id: null, sort_order: 0 },
      { id: 'current-category', parent_id: 'parent', sort_order: 0 },
      { id: 'sibling-category', parent_id: 'parent', sort_order: 1 },
    ]),
    findRelatedProducts: jest.fn(),
  };
}

describe('ListRelatedProductsUseCase', () => {
  it('fills from the same category before querying sibling categories', async () => {
    const repository = buildRepository();
    repository.findRelatedProducts
      .mockResolvedValueOnce([
        buildProduct('same-category', 'current-category'),
      ])
      .mockResolvedValueOnce([
        buildProduct('sibling-product', 'sibling-category'),
      ]);
    const useCase = new ListRelatedProductsUseCase(repository as never);

    const products = await useCase.execute('current-product', 2);

    expect(products.map((product) => product.id)).toEqual([
      'same-category',
      'sibling-product',
    ]);
    expect(repository.findRelatedProducts).toHaveBeenNthCalledWith(1, {
      categoryIds: ['current-category'],
      excludeProductIds: ['current-product'],
      take: 2,
    });
    expect(repository.findRelatedProducts).toHaveBeenNthCalledWith(2, {
      categoryIds: ['sibling-category'],
      excludeProductIds: ['current-product', 'same-category'],
      take: 1,
    });
    expect(repository.findRelatedProducts).toHaveBeenCalledTimes(2);
  });

  it('uses the global fallback when the category hierarchy cannot fill the limit', async () => {
    const repository = buildRepository();
    repository.findActiveCategoryRelations.mockResolvedValue([]);
    repository.findRelatedProducts.mockResolvedValueOnce([
      buildProduct('fallback-product', 'another-category'),
    ]);
    const useCase = new ListRelatedProductsUseCase(repository as never);

    const products = await useCase.execute('current-product', 1);

    expect(products.map((product) => product.id)).toEqual(['fallback-product']);
    expect(repository.findRelatedProducts).toHaveBeenCalledWith({
      excludeProductIds: ['current-product'],
      take: 1,
    });
  });

  it('rejects a source product that is not publicly accessible', async () => {
    const repository = buildRepository();
    repository.findRelatedProductSource.mockResolvedValue(null);
    const useCase = new ListRelatedProductsUseCase(repository as never);

    await expect(useCase.execute('missing-product')).rejects.toBeInstanceOf(
      NotFoundError,
    );
    expect(repository.findActiveCategoryRelations).not.toHaveBeenCalled();
    expect(repository.findRelatedProducts).not.toHaveBeenCalled();
  });
});
