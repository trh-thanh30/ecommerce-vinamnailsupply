import { RemoveProductUseCase } from '../use-cases/remove-product.use-case';

function makeRepository(overrides: Record<string, unknown> = {}) {
  return {
    findOneForAccess: jest.fn().mockResolvedValue({
      id: 'product-1',
      name: 'Product',
      slug: 'product',
      sku: 'SKU000001',
    }),
    transaction: jest.fn((fn) =>
      fn({
        productVariant: {
          update: jest.fn().mockResolvedValue({}),
        },
      }),
    ),
    update: jest.fn().mockResolvedValue({}),
    findActiveVariantsForProduct: jest
      .fn()
      .mockResolvedValue([{ id: 'variant-1', sku: 'VAR001', name: 'Small' }]),
    ...overrides,
  } as any;
}

describe('RemoveProductUseCase', () => {
  it('rejects unknown products', async () => {
    const repository = makeRepository({
      findOneForAccess: jest.fn().mockResolvedValue(null),
    });
    const useCase = new RemoveProductUseCase(repository);

    await expect(useCase.execute('product-1')).rejects.toThrow(
      'Product not found',
    );
    expect(repository.transaction).not.toHaveBeenCalled();
  });

  it('soft deletes product and active variants', async () => {
    const variantUpdate = jest.fn().mockResolvedValue({});
    const repository = makeRepository({
      transaction: jest.fn((fn) =>
        fn({
          productVariant: {
            update: variantUpdate,
          },
        }),
      ),
    });
    const useCase = new RemoveProductUseCase(repository);

    await useCase.execute('product-1');

    expect(repository.update).toHaveBeenCalledWith(
      'product-1',
      expect.objectContaining({
        is_deleted: true,
        name: expect.stringContaining('Product_del_'),
        slug: expect.stringContaining('product_del_'),
        sku: expect.stringContaining('SKU000001_del_'),
      }),
      expect.any(Object),
    );
    expect(repository.findActiveVariantsForProduct).toHaveBeenCalledWith(
      'product-1',
      expect.any(Object),
    );
    expect(variantUpdate).toHaveBeenCalledWith({
      where: { id: 'variant-1' },
      data: expect.objectContaining({
        is_deleted: true,
        sku: expect.stringContaining('VAR001_del_'),
        name: 'Small (DELETED)',
      }),
    });
  });
});
