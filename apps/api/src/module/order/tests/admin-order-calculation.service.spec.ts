import { fulfillment_method, payment_method, Prisma } from '@prisma/client';
import { BadRequestError, NotFoundError } from 'app/common/response';
import type { CreateAdminOrderDto } from '../dto/create-admin-order.dto';
import { AdminOrderCalculationService } from '../services/admin-order-calculation.service';

const transactionClient = { transaction: true };

function buildDto(
  overrides: Partial<CreateAdminOrderDto> = {},
): CreateAdminOrderDto {
  return {
    fulfillment_method: fulfillment_method.SHIPPING,
    customer_id: 'customer-id',
    save_address: true,
    receiver_name: 'Jane Doe',
    email: 'jane@example.com',
    receiver_phone: '0123456789',
    shipping_address: '1 Test Street, London, United Kingdom',
    zip_code: 'SW1A 1AA',
    address_line1: '1 Test Street',
    address_line2: null,
    city: 'London',
    state: null,
    country: 'United Kingdom',
    postal_code: 'SW1A 1AA',
    discount_amount: 10,
    shipping_fee: 5,
    payment_method: payment_method.CARD,
    items: [
      {
        product_id: 'product-standard',
        variant_id: null,
        quantity: 2,
        unit_price: 120,
      },
    ],
    ...overrides,
  } as CreateAdminOrderDto;
}

function buildProduct(overrides: Record<string, unknown> = {}) {
  return {
    id: 'product-standard',
    name: 'Desk',
    sku: 'DESK-001',
    images: ['desk.jpg'],
    tax_category_id: 'tax-standard',
    tax_category: {
      id: 'tax-standard',
      code: 'STANDARD',
      name: 'Standard VAT',
      rate: new Prisma.Decimal(20),
    },
    variants: [],
    ...overrides,
  };
}

function buildService(products = [buildProduct()]) {
  const repository = {
    findCustomerForOrder: jest
      .fn()
      .mockResolvedValue({ id: 'customer-id', customer_tier: 'MEMBER' }),
    findOrderProducts: jest.fn().mockResolvedValue(products),
    create: jest.fn(),
    createAddress: jest.fn(),
  };

  return {
    repository,
    service: new AdminOrderCalculationService(repository as never),
  };
}

describe('AdminOrderCalculationService', () => {
  it('rejects an empty item list without reading or writing data', async () => {
    const { repository, service } = buildService();

    await expect(service.calculate(buildDto({ items: [] }))).rejects.toThrow(
      'At least one product is required',
    );
    expect(repository.findCustomerForOrder).not.toHaveBeenCalled();
    expect(repository.findOrderProducts).not.toHaveBeenCalled();
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('calculates the same admin-entered prices, totals and included VAT', async () => {
    const { repository, service } = buildService();

    const result = await service.calculate(
      buildDto(),
      transactionClient as never,
    );

    expect(result).toEqual(
      expect.objectContaining({
        subtotal: 240,
        discountAmount: 10,
        shippingFee: 5,
        totalAmount: 235,
        vatEnabled: true,
        vatRate: 20,
        vatAmount: 39.17,
      }),
    );
    expect(result.items[0]).toEqual(
      expect.objectContaining({
        productId: 'product-standard',
        name: 'Desk',
        unitPrice: 120,
        quantity: 2,
        totalPrice: 240,
        taxRate: 20,
        taxAmount: 38.33,
      }),
    );
    expect(repository.findOrderProducts).toHaveBeenCalledWith(
      buildDto().items,
      transactionClient,
    );
    expect(repository.create).not.toHaveBeenCalled();
    expect(repository.createAddress).not.toHaveBeenCalled();
  });

  it('keeps duplicate product lines independent, including a free line and its note', async () => {
    const { service } = buildService();

    const result = await service.calculate(
      buildDto({
        discount_amount: 0,
        shipping_fee: 0,
        items: [
          {
            product_id: 'product-standard',
            variant_id: null,
            quantity: 1,
            unit_price: 120,
          },
          {
            product_id: 'product-standard',
            variant_id: null,
            quantity: 1,
            unit_price: 0,
            line_note: '  Free promotional item  ',
          },
        ],
      }),
    );

    expect(result.subtotal).toBe(120);
    expect(result.items).toHaveLength(2);
    expect(result.items[0]).toEqual(
      expect.objectContaining({
        productId: 'product-standard',
        unitPrice: 120,
        lineNote: null,
      }),
    );
    expect(result.items[1]).toEqual(
      expect.objectContaining({
        productId: 'product-standard',
        unitPrice: 0,
        totalPrice: 0,
        taxAmount: 0,
        lineNote: 'Free promotional item',
      }),
    );
  });

  it('forces pickup shipping to zero without mutating the input', async () => {
    const { service } = buildService();
    const dto = buildDto({
      fulfillment_method: fulfillment_method.PICKUP,
      customer_id: null,
      save_address: false,
      receiver_name: null,
      shipping_address: null,
      zip_code: null,
      address_line1: null,
      city: null,
      country: null,
      postal_code: null,
      shipping_fee: 99,
      payment: { type: 'CASH' },
    } as Partial<CreateAdminOrderDto>);

    const result = await service.calculate(dto);

    expect(result.shippingFee).toBe(0);
    expect(result.totalAmount).toBe(230);
    expect(dto.shipping_fee).toBe(99);
  });

  it('rejects cash on delivery for pickup', async () => {
    const { service } = buildService();

    await expect(
      service.calculate(
        buildDto({
          fulfillment_method: fulfillment_method.PICKUP,
          customer_id: null,
          payment: { type: 'CASH_ON_DELIVERY' },
        } as Partial<CreateAdminOrderDto>),
      ),
    ).rejects.toThrow(BadRequestError);
  });

  it('requires a customer for shipping orders before reading products', async () => {
    const { repository, service } = buildService();

    await expect(
      service.calculate(buildDto({ customer_id: null, shipping_address: '' })),
    ).rejects.toThrow('Shipping orders require: Customer');
    expect(repository.findOrderProducts).not.toHaveBeenCalled();
  });

  it('calculates a shipping order without an address', async () => {
    const { repository, service } = buildService();
    const result = await service.calculate(
      buildDto({
        shipping_address: null,
        zip_code: null,
        address_line1: null,
        city: null,
        postal_code: null,
      }),
    );

    expect(result.totalAmount).toBe(235);
    expect(repository.findCustomerForOrder).toHaveBeenCalledWith(
      'customer-id',
      undefined,
    );
  });

  it('requires complete fields only when saving a supplied address', async () => {
    const { repository, service } = buildService();
    const incomplete = buildDto({ city: null });

    await expect(service.calculate(incomplete)).rejects.toThrow(
      'A saved address requires: City',
    );
    await expect(
      service.calculate(buildDto({ city: null, save_address: false })),
    ).resolves.toBeDefined();
    expect(repository.findOrderProducts).toHaveBeenCalledTimes(1);
  });

  it('rejects missing products and variants', async () => {
    const missingProduct = buildService([]);
    await expect(missingProduct.service.calculate(buildDto())).rejects.toThrow(
      NotFoundError,
    );

    const missingVariant = buildService();
    await expect(
      missingVariant.service.calculate(
        buildDto({
          items: [
            {
              product_id: 'product-standard',
              variant_id: 'missing-variant',
              quantity: 1,
              unit_price: 10,
            },
          ],
        }),
      ),
    ).rejects.toThrow('Product variant not found');
  });

  it('rejects a missing customer before reading catalog products', async () => {
    const { repository, service } = buildService();
    repository.findCustomerForOrder.mockResolvedValue(null);

    await expect(service.calculate(buildDto())).rejects.toThrow(
      'Customer not found',
    );
    expect(repository.findOrderProducts).not.toHaveBeenCalled();
  });

  it('builds the selected variant snapshot', async () => {
    const { service } = buildService([
      buildProduct({
        variants: [
          {
            id: 'variant-red',
            name: 'Red',
            sku: 'DESK-RED',
            attributes: { colour: 'red' },
            image_url: 'desk-red.jpg',
          },
        ],
      }),
    ]);

    const result = await service.calculate(
      buildDto({
        items: [
          {
            product_id: 'product-standard',
            variant_id: 'variant-red',
            quantity: 1,
            unit_price: 99.99,
          },
        ],
      }),
    );

    expect(result.items[0]).toEqual(
      expect.objectContaining({
        variantId: 'variant-red',
        name: 'Desk - Red',
        sku: 'DESK-RED',
        attributes: { colour: 'red' },
        imageUrl: 'desk-red.jpg',
        unitPrice: 99.99,
      }),
    );
  });

  it('apportions discount across mixed VAT rates', async () => {
    const { service } = buildService([
      buildProduct(),
      buildProduct({
        id: 'product-zero',
        name: 'Zero-rated item',
        tax_category_id: 'tax-zero',
        tax_category: {
          id: 'tax-zero',
          code: 'ZERO',
          name: 'Zero VAT',
          rate: new Prisma.Decimal(0),
        },
      }),
    ]);

    const result = await service.calculate(
      buildDto({
        discount_amount: 20,
        shipping_fee: 0,
        items: [
          {
            product_id: 'product-standard',
            quantity: 1,
            unit_price: 100,
          },
          {
            product_id: 'product-zero',
            quantity: 1,
            unit_price: 100,
          },
        ],
      }),
    );

    expect(result).toEqual(
      expect.objectContaining({
        subtotal: 200,
        discountAmount: 20,
        totalAmount: 180,
        vatRate: 0,
        vatAmount: 15,
      }),
    );
  });

  it('never returns a negative total when discount exceeds the order value', async () => {
    const { service } = buildService();

    const result = await service.calculate(
      buildDto({ discount_amount: 500, shipping_fee: 0 }),
    );

    expect(result.totalAmount).toBe(0);
    expect(result.vatAmount).toBe(0);
  });

  it('reprices persisted snapshots without reading the current catalog', () => {
    const { repository, service } = buildService([]);

    const result = service.calculateSnapshotPricing({
      items: [
        { unit_price: 100, quantity: 1, tax_rate: 20 },
        { unit_price: 100, quantity: 1, tax_rate: 0 },
      ],
      discount_amount: 20,
      shipping_fee: 0,
    });

    expect(result).toEqual({
      subtotal: 200,
      discountAmount: 20,
      shippingFee: 0,
      totalAmount: 180,
      vatEnabled: true,
      vatRate: 0,
      vatAmount: 15,
    });
    expect(repository.findOrderProducts).not.toHaveBeenCalled();
  });
});
