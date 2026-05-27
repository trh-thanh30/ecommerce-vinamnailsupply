import { ProductImportMapper } from '../use-cases/product-import-mapper';

describe('ProductImportMapper', () => {
  const mapper = new ProductImportMapper();

  it('infers common spreadsheet headers', () => {
    expect(
      mapper.inferMapping([
        'handle',
        'title',
        'sku',
        'vendor',
        'category',
        'price',
        'variant_sku',
        'option1',
      ]),
    ).toMatchObject({
      product_key: 'handle',
      name: 'title',
      sku: 'sku',
      brand_name: 'vendor',
      category_path: 'category',
      base_price: 'price',
      variant_sku: 'variant_sku',
      option1_value: 'option1',
    });
  });

  it('groups spreadsheet rows into product drafts and variants', () => {
    const items = mapper.mapRows(
      [
        {
          row_number: 2,
          values: {
            handle: 'opi-red',
            title: 'OPI Red',
            sku: 'PROD-RED',
            price: '£12.50',
            category: 'Nails > Polish',
            image: 'https://img.test/red.jpg',
            variant_sku: 'VAR-RED-1',
            variant_title: 'Red 15ml',
            option1: '15ml',
            stock: '5',
          },
        },
        {
          row_number: 3,
          values: {
            handle: 'opi-red',
            title: 'OPI Red',
            price: '£12.50',
            variant_sku: 'VAR-RED-2',
            variant_title: 'Red 30ml',
            option1: '30ml',
          },
        },
      ],
      mapper.inferMapping([
        'handle',
        'title',
        'sku',
        'price',
        'category',
        'image',
        'variant_sku',
        'variant_title',
        'option1',
        'stock',
      ]),
    );

    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      key: 'opi_red',
      row_numbers: [2, 3],
      product: {
        name: 'OPI Red',
        sku: 'PROD-RED',
        base_price: 12.5,
        category_path: 'Nails > Polish',
        images: ['https://img.test/red.jpg'],
        quantity: 5,
      },
    });
    expect(items[0].variants).toEqual([
      expect.objectContaining({
        sku: 'VAR-RED-1',
        name: 'Red 15ml',
        attributes: { 'Option 1': '15ml' },
      }),
      expect.objectContaining({
        sku: 'VAR-RED-2',
        name: 'Red 30ml',
        attributes: { 'Option 1': '30ml' },
      }),
    ]);
  });

  it('summarizes draft status counts', () => {
    const summary = mapper.summarize({
      rows: [{ row_number: 1, values: {} }],
      items: [
        { selected: true, status: 'valid' },
        { selected: true, status: 'warning' },
        { selected: false, status: 'error' },
      ] as any,
    });

    expect(summary).toMatchObject({
      total_rows: 1,
      total_products: 3,
      selected_products: 2,
      valid_products: 1,
      warning_products: 1,
      error_products: 1,
    });
  });
});
