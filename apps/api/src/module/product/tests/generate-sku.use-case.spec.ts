import { GenerateProductSkuUseCase } from '../use-cases/generate-sku.use-case';

function makePrisma(productSkus: Array<string | null>, variantSkus: string[]) {
  return {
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
  } as any;
}

describe('GenerateProductSkuUseCase', () => {
  it('generates the next SKU after product and variant SKUs', async () => {
    const prisma = makePrisma(['SKU000002', 'SKU000010', null], ['SKU000007']);
    const useCase = new GenerateProductSkuUseCase(prisma);

    await expect(useCase.generateSku()).resolves.toBe('SKU000011');
  });

  it('generates a sequential batch from the highest existing SKU', async () => {
    const prisma = makePrisma(['SKU000003'], ['SKU000004']);
    const useCase = new GenerateProductSkuUseCase(prisma);

    await expect(useCase.generateSkuBatch(3)).resolves.toEqual([
      'SKU000005',
      'SKU000006',
      'SKU000007',
    ]);
  });

  it('uses transaction client when generating SKUs in a transaction', async () => {
    const tx = makePrisma(['SKU000001'], ['SKU000009']);
    const useCase = new GenerateProductSkuUseCase(makePrisma([], []));

    await expect(useCase.generateSkuWithTransaction(tx)).resolves.toBe(
      'SKU000010',
    );
  });
});
