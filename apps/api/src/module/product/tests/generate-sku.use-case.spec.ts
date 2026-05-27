import { GenerateProductSkuUseCase } from '../use-cases/generate-sku.use-case';

function buildUseCase(
  productSkus: Array<string | null>,
  variantSkus: string[],
) {
  const prisma = {
    product: {
      findMany: jest
        .fn()
        .mockResolvedValue(productSkus.map((sku) => ({ sku }))),
    },
    productVariant: {
      findMany: jest
        .fn()
        .mockResolvedValue(variantSkus.map((sku) => ({ sku }))),
    },
  };

  return {
    useCase: new GenerateProductSkuUseCase(prisma as any),
    prisma,
  };
}

describe('GenerateProductSkuUseCase', () => {
  it('generates the next SKU after existing product and variant SKUs', async () => {
    const { useCase } = buildUseCase(['SKU000002', 'SKU000010'], ['SKU000005']);

    await expect(useCase.generateSku()).resolves.toBe('SKU000011');
  });

  it('generates a contiguous batch from the next sequence', async () => {
    const { useCase } = buildUseCase(['SKU000099'], ['SKU000101']);

    await expect(useCase.generateSkuBatch(3)).resolves.toEqual([
      'SKU000102',
      'SKU000103',
      'SKU000104',
    ]);
  });

  it('uses transaction client when generating inside a transaction', async () => {
    const tx = {
      product: {
        findMany: jest.fn().mockResolvedValue([{ sku: 'SKU000020' }]),
      },
      productVariant: {
        findMany: jest.fn().mockResolvedValue([{ sku: 'SKU000021' }]),
      },
    };
    const { useCase } = buildUseCase([], []);

    await expect(useCase.generateSkuWithTransaction(tx as any)).resolves.toBe(
      'SKU000022',
    );
  });
});
