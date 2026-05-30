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

  it('infers inventory_stock as quantity mapping', () => {
    expect(mapper.inferMapping(['inventory_stock'])).toMatchObject({
      quantity: 'inventory_stock',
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

  it('decodes HTML entities in imported text fields', () => {
    const items = mapper.mapRows(
      [
        {
          row_number: 2,
          values: {
            handle: 'fall-25-display',
            title: 'Fall &apos;25 Nail Lacquer 36PC Acrylic Display',
            brand: 'OPI &amp; Friends',
            category: 'Nails &gt; Polish',
            description: 'A teal blue that&apos;s bold &amp; bright.',
            tags: 'New &amp; Hot | Fall &apos;25',
            option1_name: 'Finish',
            option1_value: '&quot;Gloss&quot;',
            price: '12.50',
          },
        },
      ],
      {
        product_key: 'handle',
        name: 'title',
        brand_name: 'brand',
        category_path: 'category',
        description: 'description',
        tags: 'tags',
        option1_name: 'option1_name',
        option1_value: 'option1_value',
        base_price: 'price',
      },
    );

    expect(items[0].product).toMatchObject({
      name: "Fall '25 Nail Lacquer 36PC Acrylic Display",
      brand_name: 'OPI & Friends',
      category_path: 'Nails > Polish',
      description: "A teal blue that's bold & bright.",
      tags: ['New & Hot', "Fall '25"],
    });
    expect(items[0].variants[0]).toMatchObject({
      attributes: { Finish: '"Gloss"' },
    });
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
