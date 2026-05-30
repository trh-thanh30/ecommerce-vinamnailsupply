jest.mock('../../assets/assets.service', () => ({
  AssetsService: class AssetsService {},
}));
jest.mock('../../inventory/inventory.service', () => ({
  InventoryService: class InventoryService {},
}));
jest.mock('../../product-variant/product-variant.service', () => ({
  ProductVariantService: class ProductVariantService {},
}));
jest.mock('../../tag/tag.service', () => ({
  TagService: class TagService {},
}));
jest.mock('../../tax-category/tax-category.service', () => ({
  TaxCategoryService: class TaxCategoryService {},
}));

import { customer_tier, user_role } from '@prisma/client';
import { CreateProductUseCase } from '../use-cases/create-product.use-case';

const user = {
  id: 'user-1',
  role: user_role.ADMIN,
  customer_tier: customer_tier.MEMBER,
} as any;

const dto = {
  name: 'Summer Shirt',
  category_id: 'category-1',
  tax_category_id: 'tax-1',
  base_price: 100,
  sale_price: 80,
  wholesale_price: 70,
  quantity: 5,
  min_quantity: 1,
  is_tracking: true,
  tags: ['summer', 'shirt'],
  images: ['existing.jpg'],
} as any;

function makeRepository(overrides: Record<string, unknown> = {}) {
  return {
    findExistingByName: jest.fn().mockResolvedValue(null),
    findCategoryById: jest
      .fn()
      .mockResolvedValue({ id: 'category-1', name: 'Clothing' }),
    findBrandById: jest.fn(),
    transaction: jest.fn((fn) => fn({ tx: true })),
    create: jest.fn().mockResolvedValue({
      id: 'product-1',
      name: 'Summer Shirt',
    }),
    findFullById: jest.fn().mockResolvedValue({
      id: 'product-1',
      name: 'Summer Shirt',
      base_price: 100,
      sale_price: 80,
      wholesale_price: 70,
      variants: [],
    }),
    ...overrides,
  } as any;
}

describe('CreateProductUseCase', () => {
  it('rejects duplicate product names', async () => {
    const repository = makeRepository({
      findExistingByName: jest.fn().mockResolvedValue({ id: 'product-1' }),
    });
    const useCase = new CreateProductUseCase(
      repository,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
    );

    await expect(useCase.execute(dto, user)).rejects.toThrow(
      'Product with name "Summer Shirt" already exists',
    );
    expect(repository.transaction).not.toHaveBeenCalled();
  });

  it('rejects missing or deleted categories', async () => {
    const repository = makeRepository({
      findCategoryById: jest.fn().mockResolvedValue({ is_deleted: true }),
    });
    const useCase = new CreateProductUseCase(
      repository,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      { assertActive: jest.fn().mockResolvedValue({ id: 'tax-1' }) } as any,
    );

    await expect(useCase.execute(dto, user)).rejects.toThrow(
      'Category not found',
    );
  });

  it('creates product, inventory, tags, uploads, variants, and serializes pricing', async () => {
    const repository = makeRepository();
    const assetsService = {
      uploadFile: jest.fn().mockResolvedValue({ url: 'uploaded.jpg' }),
    };
    const generateSkuUseCase = {
      generateSkuWithTransaction: jest.fn().mockResolvedValue('SKU000001'),
    };
    const tagService = {
      findOrCreateTags: jest
        .fn()
        .mockResolvedValue([{ id: 'tag-1' }, { id: 'tag-2' }]),
    };
    const variantService = { create: jest.fn().mockResolvedValue({}) };
    const inventoryService = { create: jest.fn().mockResolvedValue({}) };
    const taxCategoryService = {
      assertActive: jest.fn().mockResolvedValue({ id: 'tax-1' }),
    };
    const useCase = new CreateProductUseCase(
      repository,
      assetsService as any,
      generateSkuUseCase as any,
      tagService as any,
      variantService as any,
      inventoryService as any,
      taxCategoryService as any,
    );

    await expect(
      useCase.execute(
        {
          ...dto,
          variants: [{ name: 'Blue / M', price: 90 }],
        },
        user,
        { images: [{ originalname: 'photo.jpg' } as any] },
      ),
    ).resolves.toMatchObject({
      id: 'product-1',
      display_price: 80,
      display_compare_price: 100,
    });

    expect(assetsService.uploadFile).toHaveBeenCalledWith(
      user,
      { originalname: 'photo.jpg' },
      { folder: 'products' },
    );
    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Summer Shirt',
        slug: 'summer-shirt',
        sku: 'SKU000001',
        category_name: 'Clothing',
        images: ['existing.jpg', 'uploaded.jpg'],
        tags: { connect: [{ id: 'tag-1' }, { id: 'tag-2' }] },
      }),
      { tx: true },
    );
    expect(inventoryService.create).toHaveBeenCalledWith(
      expect.objectContaining({
        product_id: 'product-1',
        quantity: 5,
        min_quantity: 1,
        is_tracking: true,
      }),
      { tx: true },
    );
    expect(variantService.create).toHaveBeenCalledWith(
      { name: 'Blue / M', price: 90, product_id: 'product-1' },
      { tx: true },
    );
  });
});
