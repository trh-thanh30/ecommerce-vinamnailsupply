import { AssignProductImportSkusUseCase } from '../use-cases/assign-product-import-skus.use-case';

describe('AssignProductImportSkusUseCase', () => {
  it('generates product and variant SKUs only for missing values', async () => {
    const generateSkuUseCase = {
      generateSkuBatch: jest
        .fn()
        .mockResolvedValue(['SKU000010', 'SKU000011', 'SKU000012']),
    };
    const useCase = new AssignProductImportSkusUseCase(
      generateSkuUseCase as any,
    );

    const result = await useCase.execute([
      {
        product: { name: 'Missing SKU', images: [], tags: [] },
        variants: [
          { name: 'V1', attributes: {}, is_active: true },
          { name: 'V2', sku: 'KEEP-ME', attributes: {}, is_active: true },
        ],
      },
      {
        product: {
          name: 'Existing SKU',
          sku: 'PROD-KEEP',
          images: [],
          tags: [],
        },
        variants: [{ name: 'V3', attributes: {}, is_active: true }],
      },
    ] as any);

    expect(generateSkuUseCase.generateSkuBatch).toHaveBeenCalledWith(3);
    expect(result[0].product.sku).toBe('SKU000010');
    expect(result[0].variants[0].sku).toBe('SKU000011');
    expect(result[0].variants[1].sku).toBe('KEEP-ME');
    expect(result[1].product.sku).toBe('PROD-KEEP');
    expect(result[1].variants[0].sku).toBe('SKU000012');
  });

  it('does not call generator when every SKU already exists', async () => {
    const generateSkuUseCase = { generateSkuBatch: jest.fn() };
    const useCase = new AssignProductImportSkusUseCase(
      generateSkuUseCase as any,
    );

    const items = [
      {
        product: { name: 'Ready', sku: 'PROD', images: [], tags: [] },
        variants: [
          { name: 'Variant', sku: 'VAR', attributes: {}, is_active: true },
        ],
      },
    ] as any;

    await expect(useCase.execute(items)).resolves.toBe(items);
    expect(generateSkuUseCase.generateSkuBatch).not.toHaveBeenCalled();
  });
});
