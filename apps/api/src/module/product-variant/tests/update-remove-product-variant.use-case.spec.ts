import { RemoveProductVariantUseCase } from '../use-cases/remove-product-variant.use-case';
import { UpdateProductVariantUseCase } from '../use-cases/update-product-variant.use-case';

function variant(overrides: Record<string, unknown> = {}) {
  return {
    id: 'variant-1',
    product_id: 'product-1',
    name: 'Blue / M',
    sku: 'SKU001',
    price: 100,
    wholesale_price: 80,
    cost_price: 70,
    is_deleted: false,
    ...overrides,
  };
}

describe('UpdateProductVariantUseCase', () => {
  it('rejects missing/deleted variants, duplicate names, and taken SKUs', async () => {
    await expect(
      new UpdateProductVariantUseCase({
        findOne: jest.fn().mockResolvedValue(null),
      } as any).execute('variant-1', {} as any),
    ).rejects.toThrow('Product variant not found');

    await expect(
      new UpdateProductVariantUseCase({
        findOne: jest.fn().mockResolvedValue(variant()),
        findNameInProduct: jest.fn().mockResolvedValue({ id: 'variant-2' }),
      } as any).execute('variant-1', { name: 'Red / M' } as any),
    ).rejects.toThrow('Variant name Red / M already exists in product');

    await expect(
      new UpdateProductVariantUseCase({
        findOne: jest.fn().mockResolvedValue(variant()),
        findNameInProduct: jest.fn().mockResolvedValue(null),
        findVariantSku: jest.fn().mockResolvedValue({ id: 'variant-2' }),
      } as any).execute('variant-1', { sku: 'SKU002' } as any),
    ).rejects.toThrow('SKU "SKU002" is taken');
  });

  it('updates attributes, quantity, and inventory settings', async () => {
    const repository = {
      findOne: jest.fn().mockResolvedValue(variant()),
      findNameInProduct: jest.fn().mockResolvedValue(null),
      update: jest.fn().mockResolvedValue({ id: 'variant-1' }),
    } as any;
    const useCase = new UpdateProductVariantUseCase(repository);

    await useCase.execute('variant-1', {
      name: 'Blue / L',
      price: 110,
      quantity: 9,
      min_quantity: 2,
      is_tracking: true,
      options: [{ name: 'Size', value: 'L' }],
    } as any);

    expect(repository.update).toHaveBeenCalledWith('variant-1', {
      name: 'Blue / L',
      price: 110,
      attributes: { Size: 'L' },
      inventory: {
        update: {
          quantity: 9,
          min_quantity: 2,
          is_tracking: true,
        },
      },
      quantity: 9,
    });
  });

  it('clears wholesale pricing when zero is submitted', async () => {
    const repository = {
      findOne: jest.fn().mockResolvedValue(variant()),
      findNameInProduct: jest.fn().mockResolvedValue(null),
      update: jest.fn().mockResolvedValue({ id: 'variant-1' }),
    } as any;

    await new UpdateProductVariantUseCase(repository).execute('variant-1', {
      wholesale_price: 0,
    } as any);

    expect(repository.update).toHaveBeenCalledWith(
      'variant-1',
      expect.objectContaining({ wholesale_price: null }),
    );
  });
});

describe('RemoveProductVariantUseCase', () => {
  it('rejects missing variants and variants used in orders', async () => {
    await expect(
      new RemoveProductVariantUseCase({
        findOne: jest.fn().mockResolvedValue(null),
      } as any).execute('variant-1'),
    ).rejects.toThrow('Product variant not found');

    await expect(
      new RemoveProductVariantUseCase({
        findOne: jest.fn().mockResolvedValue(variant()),
        countOrderItems: jest.fn().mockResolvedValue(1),
        update: jest.fn(),
      } as any).execute('variant-1'),
    ).rejects.toThrow('Cannot delete variant that exists in orders');
  });

  it('soft deletes variant when it is not used in orders', async () => {
    const repository = {
      findOne: jest.fn().mockResolvedValue(variant()),
      countOrderItems: jest.fn().mockResolvedValue(0),
      update: jest.fn().mockResolvedValue({}),
    } as any;
    const useCase = new RemoveProductVariantUseCase(repository);

    await useCase.execute('variant-1');

    expect(repository.update).toHaveBeenCalledWith(
      'variant-1',
      expect.objectContaining({
        is_deleted: true,
        sku: expect.stringContaining('SKU001_del_'),
        name: 'Blue / M (DELETED)',
      }),
    );
  });
});
