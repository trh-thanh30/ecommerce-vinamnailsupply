import { ProductImportValidator } from '../validators/product-import.validator';

function item(overrides: Record<string, unknown> = {}) {
  return {
    key: 'item-1',
    row_numbers: [2],
    selected: true,
    status: 'valid',
    product: {
      name: 'Product 1',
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

describe('ProductImportValidator', () => {
  function buildValidator({
    existingProductSkus = [],
    existingVariantSkus = [],
  }: {
    existingProductSkus?: string[];
    existingVariantSkus?: string[];
  } = {}) {
    const repository = {
      findExistingProductImportMatches: jest.fn().mockResolvedValue(
        existingProductSkus.map((sku) => ({
          id: `product-${sku}`,
          name: `Product ${sku}`,
          sku,
          slug: `product-${sku.toLowerCase()}`,
          barcode: null,
        })),
      ),
      findExistingVariantSkus: jest
        .fn()
        .mockResolvedValue(new Set(existingVariantSkus)),
      findActiveCategories: jest.fn().mockResolvedValue([]),
    };

    return {
      validator: new ProductImportValidator(repository as any),
      repository,
    };
  }

  it('marks missing required product fields as errors and unselects the item', async () => {
    const { validator } = buildValidator();

    const [result] = await validator.validate([
      item({
        product: {
          name: '',
          sku: 'SKU-1',
          images: [],
          tags: [],
        },
      }),
    ] as any);

    expect(result.status).toBe('error');
    expect(result.selected).toBe(false);
    expect(result.errors).toEqual([
      expect.objectContaining({ code: 'missing_name', field: 'name' }),
      expect.objectContaining({ code: 'missing_price', field: 'base_price' }),
    ]);
  });

  it('marks missing category and existing SKUs as warnings', async () => {
    const { validator, repository } = buildValidator({
      existingProductSkus: ['SKU-1'],
      existingVariantSkus: ['VAR-1'],
    });

    const [result] = await validator.validate([
      item({
        product: {
          name: 'Product 1',
          sku: 'SKU-1',
          base_price: 10,
          images: [],
          tags: [],
        },
        variants: [
          {
            key: 'variant-1',
            row_number: 2,
            name: 'Variant',
            sku: 'VAR-1',
            attributes: {},
            is_active: true,
          },
        ],
      }),
    ] as any);

    expect(repository.findExistingProductImportMatches).toHaveBeenCalledWith([
      expect.objectContaining({ name: 'Product 1', sku: 'SKU-1' }),
    ]);
    expect(repository.findExistingVariantSkus).toHaveBeenCalledWith(['VAR-1']);
    expect(result.status).toBe('warning');
    expect(result.selected).toBe(true);
    expect(result.warnings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: 'missing_category' }),
        expect.objectContaining({ code: 'existing_product', field: 'sku' }),
        expect.objectContaining({ code: 'existing_variant_sku' }),
        expect.objectContaining({ code: 'missing_variant_price' }),
      ]),
    );
  });

  it('marks products that already exist by name as warnings', async () => {
    const { validator, repository } = buildValidator();
    repository.findExistingProductImportMatches.mockResolvedValueOnce([
      {
        id: 'product-id',
        name: 'Product 1',
        sku: null,
        slug: 'product-1',
        barcode: null,
      },
    ]);

    const [result] = await validator.validate([item()] as any);

    expect(result.status).toBe('warning');
    expect(result.warnings).toEqual([
      expect.objectContaining({
        code: 'existing_product',
        field: 'name',
        message: expect.stringContaining('Already exists in database'),
      }),
    ]);
  });

  it('reports duplicate SKUs inside the import file', async () => {
    const { validator } = buildValidator();

    const results = await validator.validate([
      item({ key: 'item-1', product: { ...item().product, sku: 'DUP' } }),
      item({ key: 'item-2', product: { ...item().product, sku: 'DUP' } }),
    ] as any);

    expect(results[1].status).toBe('warning');
    expect(results[1].warnings).toEqual([
      expect.objectContaining({ code: 'duplicate_sku_in_file' }),
    ]);
  });

  it('marks missing variant SKU as an item error', async () => {
    const { validator } = buildValidator();

    const [result] = await validator.validate([
      item({
        variants: [
          {
            key: 'variant-1',
            row_number: 4,
            name: 'Variant',
            attributes: {},
            is_active: true,
          },
        ],
      }),
    ] as any);

    expect(result.status).toBe('error');
    expect(result.selected).toBe(false);
    expect(result.errors).toEqual([
      expect.objectContaining({
        code: 'missing_variant_sku',
        field: 'variant_sku',
        row: 4,
      }),
    ]);
  });

  it('blocks an item when a category exists under a different parent', async () => {
    const { validator, repository } = buildValidator();
    repository.findActiveCategories.mockResolvedValueOnce([
      {
        id: 'gel-polish-id',
        name: 'Gel Polish',
        parent_id: null,
      },
      {
        id: 'dnd-id',
        name: 'DND Duo Gel Polish',
        parent_id: 'gel-polish-id',
      },
    ]);

    const [result] = await validator.validate([
      item({
        product: {
          ...item().product,
          category_path: 'DND Duo Gel Polish | Sheer Collection',
        },
      }),
    ] as any);

    expect(result.status).toBe('error');
    expect(result.selected).toBe(false);
    expect(result.errors).toEqual([
      expect.objectContaining({
        code: 'category_path_mismatch',
        field: 'category_path',
        message:
          'Category "DND Duo Gel Polish" currently exists at "Gel Polish | DND Duo Gel Polish", but the import expects "DND Duo Gel Polish | Sheer Collection"',
      }),
    ]);
  });

  it('uses a selected existing category without changing the mapped Excel path', async () => {
    const { validator, repository } = buildValidator();
    repository.findActiveCategories.mockResolvedValueOnce([
      {
        id: 'pedicure-chairs-id',
        name: 'Pedicure Chairs',
        parent_id: 'salon-furniture-id',
      },
    ]);

    const [result] = await validator.validate([
      item({
        product: {
          ...item().product,
          category_id: 'pedicure-chairs-id',
          category_path: 'Pedicure Chairs',
        },
      }),
    ] as any);

    expect(result.status).toBe('valid');
    expect(result.product.category_path).toBe('Pedicure Chairs');
    expect(result.errors).toEqual([]);
  });

  it('blocks an item when its selected category no longer exists', async () => {
    const { validator } = buildValidator();

    const [result] = await validator.validate([
      item({
        product: {
          ...item().product,
          category_id: 'deleted-category-id',
        },
      }),
    ] as any);

    expect(result.status).toBe('error');
    expect(result.errors).toEqual([
      expect.objectContaining({
        code: 'category_not_found',
        field: 'category_id',
      }),
    ]);
  });
});
