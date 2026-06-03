import { ProductImportSessionRepository } from '../repository/product-import-session.repository';

function item(overrides: Record<string, unknown> = {}) {
  return {
    key: 'item-1',
    row_numbers: [2],
    selected: true,
    status: 'valid',
    product: {
      name: 'Existing Product',
      sku: 'SKU-1',
      category_path: 'Nails',
      base_price: 10,
      images: [],
      tags: [],
    },
    variants: [],
    errors: [],
    warnings: [],
    ...overrides,
  };
}

describe('ProductImportSessionRepository', () => {
  function buildRepository() {
    const repository = new ProductImportSessionRepository(
      { get: jest.fn().mockReturnValue('/tmp') } as any,
      {} as any,
    );
    const client = {
      product: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'product-id',
          name: 'Existing Product',
          sku: 'SKU-1',
          slug: 'existing-product',
          barcode: null,
          is_deleted: false,
        }),
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'product-1',
            name: 'Product 1',
            slug: 'product-1',
            sku: 'SKU-1',
          },
          {
            id: 'product-2',
            name: 'Product 2',
            slug: 'product-2',
            sku: 'SKU-2',
          },
        ]),
        update: jest.fn().mockResolvedValue({
          id: 'product-id',
          name: 'Existing Product',
        }),
        updateMany: jest.fn().mockResolvedValue({ count: 2 }),
        deleteMany: jest.fn().mockResolvedValue({ count: 2 }),
      },
      productVariant: {
        findMany: jest
          .fn()
          .mockResolvedValue([
            { id: 'variant-1', sku: 'V-SKU-1', name: 'Variant 1' },
          ]),
        update: jest.fn(),
      },
      cartItem: {
        deleteMany: jest.fn(),
      },
      comboItem: {
        deleteMany: jest.fn(),
      },
      review: {
        deleteMany: jest.fn(),
      },
      orderItem: {
        updateMany: jest.fn(),
      },
      inventory: {
        upsert: jest.fn(),
      },
      category: {
        findFirst: jest.fn(),
        create: jest.fn(),
      },
    };

    return { repository, client };
  }

  it('preserves existing product images when an upsert import has no image columns', async () => {
    const { repository, client } = buildRepository();

    await repository.createProductWithVariants({
      item: item() as any,
      categoryId: 'category-id',
      categoryName: 'Nails',
      taxCategoryId: 'tax-id',
      mode: 'upsert',
      client: client as any,
    });

    expect(client.product.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.not.objectContaining({
          images: expect.anything(),
        }),
      }),
    );
  });

  it('updates existing product images when the import provides images', async () => {
    const { repository, client } = buildRepository();

    await repository.createProductWithVariants({
      item: item({
        product: {
          ...item().product,
          images: ['https://example.test/product.jpg'],
        },
      }) as any,
      categoryId: 'category-id',
      categoryName: 'Nails',
      taxCategoryId: 'tax-id',
      mode: 'upsert',
      client: client as any,
    });

    expect(client.product.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          images: ['https://example.test/product.jpg'],
        }),
      }),
    );
  });

  it('hard deletes products outside the imported catalog', async () => {
    const { repository, client } = buildRepository();

    const count = await repository.archiveProductsOutsideCatalog(
      ['kept-product-id'],
      client as any,
    );

    expect(count).toBe(2);
    expect(client.product.findMany).toHaveBeenCalledWith({
      where: {
        id: { notIn: ['kept-product-id'] },
        is_deleted: false,
      },
      select: {
        id: true,
      },
    });

    expect(client.cartItem.deleteMany).toHaveBeenCalledWith({
      where: { product_id: { in: ['product-1', 'product-2'] } },
    });
    expect(client.comboItem.deleteMany).toHaveBeenCalledWith({
      where: { product_id: { in: ['product-1', 'product-2'] } },
    });
    expect(client.review.deleteMany).toHaveBeenCalledWith({
      where: { product_id: { in: ['product-1', 'product-2'] } },
    });
    expect(client.orderItem.updateMany).toHaveBeenCalledWith({
      where: { product_id: { in: ['product-1', 'product-2'] } },
      data: { product_id: null },
    });
    expect(client.productVariant.findMany).toHaveBeenCalledWith({
      where: { product_id: { in: ['product-1', 'product-2'] } },
      select: { id: true },
    });
    expect(client.orderItem.updateMany).toHaveBeenCalledWith({
      where: { variant_id: { in: ['variant-1'] } },
      data: { variant_id: null },
    });
    expect(client.product.deleteMany).toHaveBeenCalledWith({
      where: { id: { in: ['product-1', 'product-2'] } },
    });
  });

  it('resolves a single category name even when the category is nested', async () => {
    const { repository, client } = buildRepository();
    const nestedCategory = {
      id: 'category-dc-duo',
      name: 'DC Duo',
      parent_id: 'gel-polish-id',
      is_deleted: false,
    };
    client.category.findFirst.mockResolvedValueOnce(nestedCategory);

    const category = await repository.findOrCreateCategoryPath(
      'DC Duo',
      true,
      client as any,
    );

    expect(category).toBe(nestedCategory);
    expect(client.category.findFirst).toHaveBeenCalledWith({
      where: {
        name: { equals: 'DC Duo', mode: 'insensitive' },
        is_deleted: false,
      },
    });
    expect(client.category.create).not.toHaveBeenCalled();
  });
});
