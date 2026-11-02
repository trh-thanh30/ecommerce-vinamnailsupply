jest.mock('../../inventory/inventory.service', () => ({
  InventoryService: class InventoryService {},
}));

import { CreateProductVariantUseCase } from '../use-cases/create-product-variant.use-case';

function makeRepository(overrides: Record<string, unknown> = {}) {
  return {
    findProductById: jest.fn().mockResolvedValue({
      id: 'product-1',
      name: 'Product',
      is_deleted: false,
    }),
    findNameInProduct: jest.fn().mockResolvedValue(null),
    findVariantSku: jest.fn().mockResolvedValue(null),
    findProductSku: jest.fn().mockResolvedValue(null),
    create: jest.fn().mockResolvedValue({
      id: 'variant-1',
      name: 'Blue / M',
    }),
    transaction: jest.fn((fn) => fn({ tx: true })),
    ...overrides,
  } as any;
}

const dto = {
  product_id: 'product-1',
  name: 'Blue / M',
  price: 100,
  wholesale_price: 80,
  cost_price: 70,
  quantity: 5,
  min_quantity: 1,
  is_tracking: true,
  options: [
    { name: 'Color', value: 'Blue' },
    { name: 'Size', value: 'M' },
  ],
} as any;

describe('CreateProductVariantUseCase', () => {
  it('rejects missing products and duplicate variant names', async () => {
    await expect(
      new CreateProductVariantUseCase(
        makeRepository({ findProductById: jest.fn().mockResolvedValue(null) }),
        {} as any,
        {} as any,
      ).execute(dto),
    ).rejects.toThrow('Product not found');

    await expect(
      new CreateProductVariantUseCase(
        makeRepository({
          findNameInProduct: jest.fn().mockResolvedValue({ id: 'variant-1' }),
        }),
        {} as any,
        {} as any,
      ).execute(dto),
    ).rejects.toThrow('Variant name Blue / M already exists in product');
  });

  it('rejects SKU collisions against variant or product SKUs', async () => {
    await expect(
      new CreateProductVariantUseCase(
        makeRepository({
          findVariantSku: jest.fn().mockResolvedValue({ id: 'variant-1' }),
        }),
        {} as any,
        {} as any,
      ).execute({ ...dto, sku: 'SKU001' }),
    ).rejects.toThrow('SKU "SKU001" already exists in system');

    await expect(
      new CreateProductVariantUseCase(
        makeRepository({
          findProductSku: jest.fn().mockResolvedValue({ id: 'product-2' }),
        }),
        {} as any,
        {} as any,
      ).execute({ ...dto, sku: 'SKU001' }),
    ).rejects.toThrow('SKU "SKU001" already exists in system');
  });

  it('creates variant and inventory inside repository transaction', async () => {
    const repository = makeRepository();
    const generateSkuUseCase = {
      generateSku: jest.fn().mockResolvedValue('SKU000001'),
    };
    const inventoryService = {
      create: jest.fn().mockResolvedValue({}),
    };
    const useCase = new CreateProductVariantUseCase(
      repository,
      generateSkuUseCase as any,
      inventoryService as any,
    );

    await expect(useCase.execute(dto)).resolves.toEqual({
      id: 'variant-1',
      name: 'Blue / M',
    });

    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        product_id: 'product-1',
        name: 'Blue / M',
        sku: 'SKU000001',
        barcode: null,
        quantity: 5,
        attributes: { Color: 'Blue', Size: 'M' },
      }),
      { tx: true },
    );
    expect(inventoryService.create).toHaveBeenCalledWith(
      {
        variant_id: 'variant-1',
        product_name: 'Product',
        variant_name: 'Blue / M',
        quantity: 5,
        min_quantity: 1,
        is_tracking: true,
      },
      { tx: true },
    );
  });

  it('stores a zero wholesale price as not configured', async () => {
    const repository = makeRepository();
    const useCase = new CreateProductVariantUseCase(
      repository,
      { generateSku: jest.fn().mockResolvedValue('SKU000001') } as any,
      { create: jest.fn().mockResolvedValue({}) } as any,
    );

    await useCase.execute({ ...dto, wholesale_price: 0 });

    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({ wholesale_price: null }),
      { tx: true },
    );
  });

  it('uses provided transaction and transaction SKU generator', async () => {
    const tx = { tx: true };
    const repository = makeRepository();
    const generateSkuUseCase = {
      generateSkuWithTransaction: jest.fn().mockResolvedValue('SKU000002'),
    };
    const useCase = new CreateProductVariantUseCase(
      repository,
      generateSkuUseCase as any,
      { create: jest.fn().mockResolvedValue({}) } as any,
    );

    await useCase.execute(dto, tx as any);

    expect(repository.transaction).not.toHaveBeenCalled();
    expect(generateSkuUseCase.generateSkuWithTransaction).toHaveBeenCalledWith(
      tx,
    );
    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({ sku: 'SKU000002' }),
      tx,
    );
  });
});
