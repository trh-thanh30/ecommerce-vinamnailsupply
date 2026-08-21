import { Prisma, customer_tier, order_status, tax_mode } from '@prisma/client';
import { CreateOrderUseCase } from '../use-cases/create-order.use-case';
import { ORDER_CODE_PREFIX } from '../utils/order-code-prefix';

function buildCartItem(id: string, productId: string, price: number) {
  return {
    id,
    product_id: productId,
    variant_id: null,
    quantity: 2,
    product: {
      id: productId,
      name: `Product ${productId}`,
      sku: `SKU-${productId}`,
      base_price: new Prisma.Decimal(price),
      sale_price: null,
      wholesale_price: null,
      images: [`${productId}.jpg`],
    },
    variant: null,
  };
}

describe('CreateOrderUseCase VAT snapshots', () => {
  it('persists the order VAT snapshot and item tax snapshots from checkout state', async () => {
    const tx = {} as Prisma.TransactionClient;
    const orderRepository = {
      create: jest.fn().mockResolvedValue({ id: 'order-id' }),
      findCustomerTier: jest
        .fn()
        .mockResolvedValue({ customer_tier: customer_tier.MEMBER }),
    };
    const generateCodeOrder = {
      generateOrderCode: jest.fn().mockResolvedValue('ORD-TEST-001'),
    };
    const useCase = new CreateOrderUseCase(
      orderRepository as any,
      generateCodeOrder as any,
    );

    await useCase.execute(
      'customer-id',
      {
        id: 'address-id',
        first_name: 'Jane',
        last_name: 'Doe',
        receiver_name: 'Jane Doe',
        email: 'jane@example.com',
        phone: '0123456789',
        address_line1: '1 Test Street',
        address_line2: null,
        city: 'London',
        state: null,
        postal_code: 'SW1A 1AA',
        country: 'GB',
        company: null,
        note: null,
        customer_id: 'customer-id',
        is_default: false,
        created_at: new Date(),
        updated_at: new Date(),
      },
      [
        buildCartItem('cart-item-1', 'product-1', 120),
        buildCartItem('cart-item-2', 'product-2', 105),
      ] as any,
      null,
      450,
      50,
      5,
      405,
      {
        vat_enabled: true,
        vat_rate: 0,
        vat_label: 'VAT',
        vat_amount: 45,
        tax_mode: tax_mode.INCLUDED,
      },
      [
        {
          cart_item_id: 'cart-item-1',
          tax_category_id: 'tax-standard',
          tax_category_code: 'STANDARD',
          tax_category_name: 'Standard VAT',
          tax_rate: 20,
          tax_amount: 36,
          tax_label: 'VAT',
        },
        {
          cart_item_id: 'cart-item-2',
          tax_category_id: 'tax-reduced',
          tax_category_code: 'REDUCED',
          tax_category_name: 'Reduced VAT',
          tax_rate: 5,
          tax_amount: 9,
          tax_label: 'VAT',
        },
      ],
      'Leave at reception',
      tx,
    );

    expect(generateCodeOrder.generateOrderCode).toHaveBeenCalledWith(
      ORDER_CODE_PREFIX.STANDARD,
      tx,
    );

    expect(orderRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        order_code: 'ORD-TEST-001',
        invoice_number: null,
        invoice_issued_at: null,
        customer_id: 'customer-id',
        address_id: 'address-id',
        status: order_status.PENDING,
        vat_enabled: true,
        tax_mode: tax_mode.INCLUDED,
        note: 'Leave at reception',
        items: {
          create: [
            expect.objectContaining({
              product_id: 'product-1',
              position: 0,
              line_note: null,
              tax_category_id: 'tax-standard',
              tax_category_code: 'STANDARD',
              tax_category_name: 'Standard VAT',
              tax_label: 'VAT',
            }),
            expect.objectContaining({
              product_id: 'product-2',
              position: 1,
              line_note: null,
              tax_category_id: 'tax-reduced',
              tax_category_code: 'REDUCED',
              tax_category_name: 'Reduced VAT',
              tax_label: 'VAT',
            }),
          ],
        },
      }),
      tx,
    );

    const data = orderRepository.create.mock.calls[0][0];
    expect(data.vat_rate.toString()).toBe('0');
    expect(data.vat_amount.toString()).toBe('45');
    expect(data.subtotal.toString()).toBe('450');
    expect(data.discount_amount.toString()).toBe('50');
    expect(data.shipping_fee.toString()).toBe('5');
    expect(data.total_amount.toString()).toBe('405');
    expect(data.items.create[0].tax_rate.toString()).toBe('20');
    expect(data.items.create[0].tax_amount.toString()).toBe('36');
    expect(data.items.create[1].tax_rate.toString()).toBe('5');
    expect(data.items.create[1].tax_amount.toString()).toBe('9');
  });
});
