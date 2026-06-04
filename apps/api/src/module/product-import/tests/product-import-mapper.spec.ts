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

  it('infers product export headers for round-trip imports', () => {
    expect(
      mapper.inferMapping([
        'index',
        'name',
        'sku',
        'barcode',
        'category_name',
        'brand_name',
        'base_price',
        'sale_price',
        'wholesale_price',
        'cost_price',
        'quantity',
        'weight',
        'length',
        'width',
        'height',
        'parcel_type',
        'is_physical',
        'is_liquid',
        'is_big_size',
        'is_flammable',
        'no_free_shipping',
        'status',
        'is_featured',
        'tags',
        'warehouse_loc',
        'inventory_min_quantity',
        'inventory_is_tracking',
      ]),
    ).toMatchObject({
      name: 'name',
      sku: 'sku',
      barcode: 'barcode',
      category_path: 'category_name',
      brand_name: 'brand_name',
      base_price: 'base_price',
      sale_price: 'sale_price',
      wholesale_price: 'wholesale_price',
      cost_price: 'cost_price',
      quantity: 'quantity',
      weight: 'weight',
      length: 'length',
      width: 'width',
      height: 'height',
      parcel_type: 'parcel_type',
      is_physical: 'is_physical',
      is_liquid: 'is_liquid',
      is_big_size: 'is_big_size',
      is_flammable: 'is_flammable',
      no_free_shipping: 'no_free_shipping',
      status: 'status',
      is_featured: 'is_featured',
      tags: 'tags',
      warehouse_loc: 'warehouse_loc',
      min_quantity: 'inventory_min_quantity',
      is_tracking: 'inventory_is_tracking',
    });
  });

  it('maps product export row values into import drafts', () => {
    const items = mapper.mapRows(
      [
        {
          row_number: 2,
          values: {
            name: 'Round Trip Product',
            sku: 'SKU-RT',
            barcode: 'BAR-RT',
            category_name: 'Gel Polish',
            brand_name: 'OPI',
            base_price: '12.50',
            sale_price: '10.00',
            wholesale_price: '8.00',
            cost_price: '6.00',
            quantity: '9',
            weight: '1.25',
            length: '10',
            width: '5',
            height: '3',
            parcel_type: 'SMALL_PARCEL',
            is_physical: 'true',
            is_liquid: 'false',
            is_big_size: 'true',
            is_flammable: 'false',
            no_free_shipping: 'true',
            status: 'INACTIVE',
            is_featured: 'true',
            tags: 'sale, gel',
            warehouse_loc: 'Aisle 3',
            inventory_min_quantity: '2',
            inventory_is_tracking: 'true',
          },
        },
      ],
      mapper.inferMapping([
        'name',
        'sku',
        'barcode',
        'category_name',
        'brand_name',
        'base_price',
        'sale_price',
        'wholesale_price',
        'cost_price',
        'quantity',
        'weight',
        'length',
        'width',
        'height',
        'parcel_type',
        'is_physical',
        'is_liquid',
        'is_big_size',
        'is_flammable',
        'no_free_shipping',
        'status',
        'is_featured',
        'tags',
        'warehouse_loc',
        'inventory_min_quantity',
        'inventory_is_tracking',
      ]),
    );

    expect(items[0].product).toMatchObject({
      name: 'Round Trip Product',
      sku: 'SKU-RT',
      barcode: 'BAR-RT',
      category_path: 'Gel Polish',
      brand_name: 'OPI',
      base_price: 12.5,
      sale_price: 10,
      wholesale_price: 8,
      cost_price: 6,
      quantity: 9,
      weight: 1.25,
      length: 10,
      width: 5,
      height: 3,
      parcel_type: 'SMALL_PARCEL',
      is_physical: true,
      is_liquid: false,
      is_big_size: true,
      is_flammable: false,
      no_free_shipping: true,
      status: 'INACTIVE',
      is_featured: true,
      tags: ['sale', 'gel'],
      warehouse_loc: 'Aisle 3',
      min_quantity: 2,
      is_tracking: true,
    });
  });

  it('treats exported placeholder values as empty import values', () => {
    const items = mapper.mapRows(
      [
        {
          row_number: 2,
          values: {
            name: 'Dummy product',
            sku: 'DUMMY',
            category_name: '—',
            base_price: '1',
            wholesale_price: '—',
          },
        },
      ],
      mapper.inferMapping([
        'name',
        'sku',
        'category_name',
        'base_price',
        'wholesale_price',
      ]),
    );

    expect(items[0].product).toMatchObject({
      name: 'Dummy product',
      sku: 'DUMMY',
      base_price: 1,
    });
    expect(items[0].product.category_path).toBeUndefined();
    expect(items[0].product.wholesale_price).toBeUndefined();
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
