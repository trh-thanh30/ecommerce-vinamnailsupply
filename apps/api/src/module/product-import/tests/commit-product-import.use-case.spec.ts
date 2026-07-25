jest.mock('app/module/assets/assets.service', () => ({
  AssetsService: class AssetsService {},
}));

import { BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CategoryPathConflictError } from '../category-path-conflict.error';
import { CommitProductImportUseCase } from '../use-cases/commit-product-import.use-case';

function validItem(overrides: Record<string, unknown> = {}) {
  return {
    key: 'item-1',
    selected: true,
    status: 'valid',
    product: {
      name: 'Product 1',
      sku: 'SKU000001',
      category_path: 'Nails',
      images: [],
      tags: [],
      base_price: 10,
    },
    variants: [],
    ...overrides,
  };
}

function buildUseCase(
  items = [validItem()],
  savedResult = { action: 'created' as const, productId: 'product-id' },
) {
  const repository = {
    getSession: jest.fn().mockResolvedValue({
      id: 'session-id',
      status: 'ready',
      items,
    }),
    transaction: jest.fn((callback) => callback({ tx: true })),
    getDefaultTaxCategory: jest.fn().mockResolvedValue({ id: 'tax-id' }),
    findOrCreateBrand: jest
      .fn()
      .mockResolvedValue({ id: 'brand-id', name: 'Brand' }),
    findBrandById: jest
      .fn()
      .mockResolvedValue({ id: 'brand-id', name: 'Brand' }),
    findOrCreateCategoryPath: jest
      .fn()
      .mockResolvedValue({ id: 'category-id', name: 'Nails' }),
    findCategoryById: jest
      .fn()
      .mockResolvedValue({ id: 'category-id', name: 'Nails' }),
    createProductWithVariants: jest.fn().mockResolvedValue(savedResult),
    findExistingProductImportMatches: jest.fn().mockResolvedValue([]),
    findProductIdsOutsideCatalog: jest
      .fn()
      .mockResolvedValue(['obsolete-1', 'obsolete-2']),
    saveSession: jest.fn(),
    updateSessionProgress: jest.fn(),
  };
  const convertImages = {
    execute: jest.fn((item) => Promise.resolve({ item, issues: [] })),
  };
  const generateSku = {
    generateSkuWithTransaction: jest.fn().mockResolvedValue('SKU000999'),
  };
  const hardDeleteProduct = {
    executeMany: jest.fn().mockResolvedValue(2),
  };

  return {
    useCase: new CommitProductImportUseCase(
      repository as any,
      repository as any,
      convertImages as any,
      generateSku as any,
      hardDeleteProduct as any,
    ),
    repository,
    convertImages,
    generateSku,
    hardDeleteProduct,
  };
}

describe('CommitProductImportUseCase', () => {
  it('requires a ready session', async () => {
    const { useCase, repository } = buildUseCase();
    repository.getSession.mockResolvedValueOnce({
      status: 'processing',
      items: [],
    });

    await expect(
      useCase.execute('session-id', {
        selected_item_keys: ['item-1'],
        mode: 'create_only',
        create_missing_brand: true,
        create_missing_category: true,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('commits selected valid items and marks the session committed', async () => {
    const { useCase, repository } = buildUseCase();

    const result = await useCase.execute('session-id', {
      selected_item_keys: ['item-1'],
      mode: 'create_only',
      create_missing_brand: true,
      create_missing_category: true,
      default_tax_category_id: 'tax-id',
    });

    expect(repository.createProductWithVariants).toHaveBeenCalledWith(
      expect.objectContaining({
        item: expect.objectContaining({ key: 'item-1' }),
        categoryId: 'category-id',
        taxCategoryId: 'tax-id',
        mode: 'create_only',
      }),
    );
    expect(repository.saveSession).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'committed', progress: 100 }),
    );
    expect(result).toMatchObject({ created: 1, failed: 0 });
  });

  it('archives products outside the committed import when replacing the catalog', async () => {
    const { useCase, repository, hardDeleteProduct } = buildUseCase();

    const result = await useCase.execute('session-id', {
      selected_item_keys: ['item-1'],
      mode: 'upsert',
      create_missing_brand: true,
      create_missing_category: true,
      replace_catalog: true,
    });

    expect(repository.findProductIdsOutsideCatalog).toHaveBeenCalledWith([
      'product-id',
    ]);
    expect(hardDeleteProduct.executeMany).toHaveBeenCalledWith([
      'obsolete-1',
      'obsolete-2',
    ]);
    expect(result).toMatchObject({ created: 1, archived: 2, failed: 0 });
  });

  it('runs catalog replacement even when selected imports fail', async () => {
    const { useCase, repository } = buildUseCase([validItem()], {
      action: 'failed' as const,
      field: 'sku',
      message: 'Product conflicts',
    });

    const result = await useCase.execute('session-id', {
      selected_item_keys: ['item-1'],
      mode: 'create_only',
      create_missing_brand: true,
      create_missing_category: true,
      replace_catalog: true,
    });

    expect(repository.findProductIdsOutsideCatalog).toHaveBeenCalled();
    expect(result).toMatchObject({ failed: 1, archived: 2 });
  });

  it('keeps matching existing products for selected items even if their import fails', async () => {
    const { useCase, repository } = buildUseCase([validItem()], {
      action: 'failed' as const,
      field: 'sku',
      message: 'Product conflicts',
    });

    repository.findExistingProductImportMatches.mockResolvedValueOnce([
      { id: 'existing-product-id', name: 'Product 1', sku: 'SKU000001' },
    ]);

    const result = await useCase.execute('session-id', {
      selected_item_keys: ['item-1'],
      mode: 'create_only',
      create_missing_brand: true,
      create_missing_category: true,
      replace_catalog: true,
    });

    expect(repository.findProductIdsOutsideCatalog).toHaveBeenCalledWith([
      'existing-product-id',
    ]);
    expect(result).toMatchObject({ failed: 1, archived: 2 });
  });

  it('persists lightweight commit progress instead of saving the full session payload', async () => {
    const items = [
      validItem({
        key: 'item-1',
        product: { ...validItem().product, name: 'Product 1' },
      }),
      validItem({
        key: 'item-2',
        product: { ...validItem().product, name: 'Product 2' },
      }),
      validItem({
        key: 'item-3',
        product: { ...validItem().product, name: 'Product 3' },
      }),
    ];
    const { useCase, repository } = buildUseCase(items);

    await useCase.execute('session-id', {
      selected_item_keys: ['item-1', 'item-2', 'item-3'],
      mode: 'create_only',
      create_missing_brand: true,
      create_missing_category: true,
    });

    expect(repository.updateSessionProgress).toHaveBeenCalledWith(
      'session-id',
      expect.objectContaining({ status: 'committing', progress: 8 }),
    );
    expect(repository.updateSessionProgress).toHaveBeenCalledWith(
      'session-id',
      expect.objectContaining({ status: 'committing', progress: 90 }),
    );
    expect(repository.saveSession).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'committed', progress: 100 }),
    );
    expect(repository.saveSession).not.toHaveBeenCalledWith(
      expect.objectContaining({ status: 'committing' }),
    );
  });

  it('throttles commit progress persistence for larger imports', async () => {
    const items = Array.from({ length: 25 }, (_, index) =>
      validItem({
        key: `item-${index + 1}`,
        product: {
          ...validItem().product,
          name: `Product ${index + 1}`,
          sku: `SKU${String(index + 1).padStart(6, '0')}`,
        },
      }),
    );
    const { useCase, repository } = buildUseCase(items);

    await useCase.execute('session-id', {
      selected_item_keys: items.map((item) => item.key),
      mode: 'create_only',
      create_missing_brand: true,
      create_missing_category: true,
    });

    expect(repository.updateSessionProgress).toHaveBeenCalledTimes(4);
    expect(repository.updateSessionProgress).toHaveBeenNthCalledWith(
      1,
      'session-id',
      expect.objectContaining({ status: 'committing', progress: 8 }),
    );
    expect(repository.updateSessionProgress).toHaveBeenNthCalledWith(
      2,
      'session-id',
      expect.objectContaining({ status: 'committing', progress: 41 }),
    );
    expect(repository.updateSessionProgress).toHaveBeenNthCalledWith(
      3,
      'session-id',
      expect.objectContaining({ status: 'committing', progress: 74 }),
    );
    expect(repository.updateSessionProgress).toHaveBeenNthCalledWith(
      4,
      'session-id',
      expect.objectContaining({ status: 'committing', progress: 90 }),
    );
  });

  it('reuses brand and category lookups for repeated commit values', async () => {
    const items = Array.from({ length: 3 }, (_, index) =>
      validItem({
        key: `item-${index + 1}`,
        product: {
          ...validItem().product,
          name: `Product ${index + 1}`,
          sku: `SKU${String(index + 1).padStart(6, '0')}`,
          brand_name: 'Moonshine',
          category_path: 'Nails > Gel',
        },
      }),
    );
    const { useCase, repository } = buildUseCase(items);

    await useCase.execute('session-id', {
      selected_item_keys: items.map((item) => item.key),
      mode: 'create_only',
      create_missing_brand: true,
      create_missing_category: true,
    });

    expect(repository.findOrCreateBrand).toHaveBeenCalledTimes(1);
    expect(repository.findOrCreateBrand).toHaveBeenCalledWith(
      'Moonshine',
      true,
      { tx: true },
    );
    expect(repository.findOrCreateCategoryPath).toHaveBeenCalledTimes(1);
    expect(repository.findOrCreateCategoryPath).toHaveBeenCalledWith(
      'Nails > Gel',
      true,
      { tx: true },
    );
    expect(repository.createProductWithVariants).toHaveBeenCalledTimes(3);
  });

  it('converts imported image URLs before saving products', async () => {
    const { useCase, repository, convertImages } = buildUseCase();
    convertImages.execute.mockResolvedValueOnce({
      item: validItem({
        product: {
          ...validItem().product,
          images: ['http://localhost:3000/cdn/products/imports/image.jpg'],
        },
      }),
      issues: [
        {
          level: 'warning',
          code: 'image_download_failed',
          message: 'Could not convert image',
          field: 'images',
        },
      ],
    });

    const result = await useCase.execute('session-id', {
      selected_item_keys: ['item-1'],
      mode: 'create_only',
      create_missing_brand: true,
      create_missing_category: true,
    });

    expect(repository.createProductWithVariants).toHaveBeenCalledWith(
      expect.objectContaining({
        item: expect.objectContaining({
          product: expect.objectContaining({
            images: ['http://localhost:3000/cdn/products/imports/image.jpg'],
          }),
        }),
      }),
    );
    expect(result.issues).toEqual([
      expect.objectContaining({ code: 'image_download_failed' }),
    ]);
  });

  it('generates a product SKU during commit when the edited draft SKU is empty', async () => {
    const item = validItem({
      product: {
        ...validItem().product,
        sku: '',
      },
    });
    const { useCase, repository, generateSku } = buildUseCase([item]);

    await useCase.execute('session-id', {
      selected_item_keys: ['item-1'],
      mode: 'create_only',
      create_missing_brand: true,
      create_missing_category: true,
    });

    expect(generateSku.generateSkuWithTransaction).toHaveBeenCalledWith({
      tx: true,
    });
    expect(repository.createProductWithVariants).toHaveBeenCalledWith(
      expect.objectContaining({
        item: expect.objectContaining({
          product: expect.objectContaining({
            sku: 'SKU000999',
          }),
        }),
      }),
    );
  });

  it('returns failed issues from repository conflicts instead of throwing', async () => {
    const { useCase } = buildUseCase([validItem()], {
      action: 'failed' as const,
      field: 'barcode',
      message: 'Product conflicts with an existing barcode',
    });

    const result = await useCase.execute('session-id', {
      selected_item_keys: ['item-1'],
      mode: 'create_only',
      create_missing_brand: true,
      create_missing_category: true,
    });

    expect(result.failed).toBe(1);
    expect(result.issues).toEqual([
      expect.objectContaining({
        field: 'barcode',
        message: 'Product conflicts with an existing barcode',
      }),
    ]);
  });

  it('converts Prisma unique constraint errors into failed import issues', async () => {
    const { useCase, repository } = buildUseCase();
    repository.transaction.mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: 'test',
        meta: { target: ['barcode'] },
      }),
    );

    const result = await useCase.execute('session-id', {
      selected_item_keys: ['item-1'],
      mode: 'create_only',
      create_missing_brand: true,
      create_missing_category: true,
    });

    expect(result.failed).toBe(1);
    expect(result.issues).toEqual([
      expect.objectContaining({
        code: 'unique_constraint',
        field: 'barcode',
      }),
    ]);
  });

  it('converts category path conflicts into failed import issues', async () => {
    const { useCase, repository } = buildUseCase();
    repository.transaction.mockRejectedValueOnce(
      new CategoryPathConflictError(
        'DND Duo Gel Polish',
        'DND Duo Gel Polish | Sheer Collection',
        'Gel Polish | DND Duo Gel Polish',
      ),
    );

    const result = await useCase.execute('session-id', {
      selected_item_keys: ['item-1'],
      mode: 'create_only',
      create_missing_category: true,
    });

    expect(result.failed).toBe(1);
    expect(result.issues).toEqual([
      expect.objectContaining({
        code: 'category_path_mismatch',
        field: 'category_path',
      }),
    ]);
    expect(repository.createProductWithVariants).not.toHaveBeenCalled();
  });
});
