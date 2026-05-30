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

function buildUseCase(
  productSkus: Array<string | null>,
  variantSkus: string[],
) {
  const prisma = makePrisma(productSkus, variantSkus);

  return {
    useCase: new GenerateProductSkuUseCase(prisma),
    prisma,
  };
}

describe('GenerateProductSkuUseCase', () => {
  it('generates the next SKU after existing product and variant SKUs', async () => {
    const { useCase } = buildUseCase(
      ['SKU000002', 'SKU000010', null],
      ['SKU000007'],
    );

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
    const tx = makePrisma(['SKU000020'], ['SKU000021']);
    const { useCase } = buildUseCase([], []);

    await expect(useCase.generateSkuWithTransaction(tx)).resolves.toBe(
      'SKU000022',
    );
  });
});
