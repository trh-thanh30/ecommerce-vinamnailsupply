import {
  fulfillment_method,
  Prisma,
  order_source,
  order_status,
  payment_method,
  payment_status,
  tax_mode,
} from '@prisma/client';
import { ConflictError, NotFoundError } from 'app/common/response';

jest.mock('stripe', () => jest.fn(), { virtual: true });

import { CreateAdminOrderUseCase } from '../use-cases/create-admin-order.use-case';
import { ORDER_CODE_PREFIX } from '../utils/order-code-prefix';

const actor = { id: 'staff-id' };
const tx = { tx: true };

function buildDto(overrides: Record<string, unknown> = {}) {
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
    payment_method: payment_method.STRIPE,
    note: 'Internal note',
    items: [
      {
        product_id: 'product-id',
        variant_id: null,
        quantity: 2,
        unit_price: 120,
        line_note: 'Promotional bundle',
      },
    ],
    ...overrides,
  };
}

function buildProduct(overrides: Record<string, unknown> = {}) {
  return {
    id: 'product-id',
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

function buildRepository(overrides: Record<string, unknown> = {}) {
  return {
    transaction: jest.fn((callback) => callback(tx)),
    findByInvoiceNumber: jest.fn().mockResolvedValue(null),
    findCustomerForOrder: jest.fn().mockResolvedValue({
      id: 'customer-id',
      customer_tier: 'MEMBER',
    }),
    findCustomerAddress: jest.fn(),
    createAddress: jest.fn().mockResolvedValue({ id: 'address-id' }),
    findOrderProducts: jest.fn().mockResolvedValue([buildProduct()]),
    createOrder: jest.fn().mockResolvedValue({ id: 'order-id' }),
    createInvoiceNumberChange: jest.fn().mockResolvedValue(undefined),
    findDetailsByCode: jest.fn().mockResolvedValue({ order_code: 'VNT000001' }),
    ...overrides,
  };
}

function buildNotificationService() {
  return {
    sendAdminCreatedOrderConfirmation: jest.fn().mockResolvedValue(undefined),
    sendOrderPaymentLink: jest.fn().mockResolvedValue(undefined),
  };
}

function buildPaymentLinkUseCase() {
  return { execute: jest.fn() };
}

function buildInvoiceNumberAllocator() {
  return {
    issueForOrderWithTransaction: jest.fn().mockResolvedValue(undefined),
    syncSequenceWithInvoiceNumberWithTransaction: jest
      .fn()
      .mockResolvedValue(false),
  };
}

describe('CreateAdminOrderUseCase', () => {
  it('creates an anonymous in-store pickup without customer or shipping details', async () => {
    const repository = buildRepository();
    const generateOrderCodeUseCase = {
      generateOrderCode: jest.fn().mockResolvedValue('VNT000001'),
    };
    const useCase = new CreateAdminOrderUseCase(
      repository as any,
      generateOrderCodeUseCase as any,
      buildNotificationService() as any,
      buildPaymentLinkUseCase() as any,
      buildInvoiceNumberAllocator() as any,
    );

    await useCase.execute(
      buildDto({
        fulfillment_method: fulfillment_method.PICKUP,
        customer_id: null,
        receiver_name: null,
        receiver_phone: null,
        shipping_address: null,
        zip_code: null,
        address_line1: null,
        city: null,
        country: null,
        postal_code: null,
        shipping_fee: 99,
        payment: { type: 'CASH' },
      }) as any,
      actor as any,
    );

    expect(repository.findCustomerForOrder).not.toHaveBeenCalled();
    expect(repository.createAddress).not.toHaveBeenCalled();
    expect(generateOrderCodeUseCase.generateOrderCode).toHaveBeenCalledWith(
      ORDER_CODE_PREFIX.ADMIN,
      tx,
    );
    expect(repository.createOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        fulfillment_method: fulfillment_method.PICKUP,
        customer_id: null,
        address_id: null,
        receiver_name: null,
        shipping_address: null,
      }),
      tx,
    );
    const data = repository.createOrder.mock.calls[0][0];
    expect(data.shipping_fee.toString()).toBe('0');
    expect(data.total_amount.toString()).toBe('230');
  });

  it('uses VNT for a shipping order paid by card', async () => {
    const repository = buildRepository();
    const generateOrderCodeUseCase = {
      generateOrderCode: jest.fn().mockResolvedValue('VNT000012'),
    };
    const useCase = new CreateAdminOrderUseCase(
      repository as any,
      generateOrderCodeUseCase as any,
      buildNotificationService() as any,
      buildPaymentLinkUseCase() as any,
      buildInvoiceNumberAllocator() as any,
    );

    await useCase.execute(
      buildDto({ payment: { type: 'CARD' } }) as any,
      actor as any,
    );

    expect(generateOrderCodeUseCase.generateOrderCode).toHaveBeenCalledWith(
      ORDER_CODE_PREFIX.ADMIN,
      tx,
    );
    expect(repository.createOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        order_code: 'VNT000012',
        invoice_number: null,
      }),
      tx,
    );
  });

  it('rejects cash on delivery for in-store pickup', async () => {
    const repository = buildRepository();
    const useCase = new CreateAdminOrderUseCase(
      repository as any,
      {
        generateOrderCode: jest.fn().mockResolvedValue('VNT000002'),
      } as any,
      buildNotificationService() as any,
      buildPaymentLinkUseCase() as any,
      buildInvoiceNumberAllocator() as any,
    );

    await expect(
      useCase.execute(
        buildDto({
          fulfillment_method: fulfillment_method.PICKUP,
          customer_id: null,
          payment: { type: 'CASH_ON_DELIVERY' },
        }) as any,
        actor as any,
      ),
    ).rejects.toThrow(
      'Cash on delivery is not available for in-store pickup orders',
    );
    expect(repository.createOrder).not.toHaveBeenCalled();
  });

  it('keeps an optional saved customer address for in-store pickup', async () => {
    const repository = buildRepository({
      findCustomerAddress: jest
        .fn()
        .mockResolvedValue({ id: 'pickup-address-id' }),
    });
    const useCase = new CreateAdminOrderUseCase(
      repository as any,
      {
        generateOrderCode: jest.fn().mockResolvedValue('VNT000003'),
      } as any,
      buildNotificationService() as any,
      buildPaymentLinkUseCase() as any,
      buildInvoiceNumberAllocator() as any,
    );

    await useCase.execute(
      buildDto({
        fulfillment_method: fulfillment_method.PICKUP,
        customer_id: 'customer-id',
        address_id: 'pickup-address-id',
        shipping_address: '1 Pickup Street, London',
        payment: { type: 'CASH' },
      }) as any,
      actor as any,
    );

    expect(repository.findCustomerAddress).toHaveBeenCalledWith(
      'customer-id',
      'pickup-address-id',
      tx,
    );
    expect(repository.createOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        fulfillment_method: fulfillment_method.PICKUP,
        address_id: 'pickup-address-id',
        shipping_address: '1 Pickup Street, London',
      }),
      tx,
    );
  });

  it('keeps the customer mandatory for shipping orders', async () => {
    const repository = buildRepository();
    const useCase = new CreateAdminOrderUseCase(
      repository as any,
      { generateOrderCode: jest.fn().mockResolvedValue('VNT000004') } as any,
      buildNotificationService() as any,
      buildPaymentLinkUseCase() as any,
      buildInvoiceNumberAllocator() as any,
    );

    await expect(
      useCase.execute(
        buildDto({ customer_id: null, shipping_address: '' }) as any,
        actor as any,
      ),
    ).rejects.toThrow('Shipping orders require: Customer');
    expect(repository.createOrder).not.toHaveBeenCalled();
  });

  it('creates a pending shipping order without an address or address-book entry', async () => {
    const repository = buildRepository();
    const useCase = new CreateAdminOrderUseCase(
      repository as any,
      { generateOrderCode: jest.fn().mockResolvedValue('VNT000004') } as any,
      buildNotificationService() as any,
      buildPaymentLinkUseCase() as any,
      buildInvoiceNumberAllocator() as any,
    );

    await useCase.execute(
      buildDto({
        shipping_address: null,
        zip_code: null,
        address_line1: null,
        city: null,
        postal_code: null,
      }) as any,
      actor as any,
    );

    expect(repository.createAddress).not.toHaveBeenCalled();
    expect(repository.createOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        status: order_status.PENDING,
        customer_id: 'customer-id',
        address_id: null,
        shipping_address: null,
        zip_code: null,
      }),
      tx,
    );
  });

  it('creates a real pending admin order with a pending payment snapshot and no inventory side effects', async () => {
    const repository = buildRepository();
    const generateOrderCodeUseCase = {
      generateOrderCode: jest.fn().mockResolvedValue('VNT000001'),
    };
    const notificationService = buildNotificationService();
    const invoiceNumberAllocator = buildInvoiceNumberAllocator();
    const paymentLinkUseCase = {
      execute: jest.fn().mockResolvedValue({
        payment_link_url: 'https://checkout.stripe.test/cs_new',
        checkout_session_id: 'cs_new',
      }),
    };
    const useCase = new CreateAdminOrderUseCase(
      repository as any,
      generateOrderCodeUseCase as any,
      notificationService as any,
      paymentLinkUseCase as any,
      invoiceNumberAllocator as any,
    );

    const result = await useCase.execute(
      buildDto({ payment: { type: 'STRIPE' } }) as any,
      actor as any,
    );

    expect(result.order_code).toBe('VNT000001');
    expect(generateOrderCodeUseCase.generateOrderCode).toHaveBeenCalledWith(
      ORDER_CODE_PREFIX.ADMIN,
      tx,
    );
    expect(repository.createAddress).toHaveBeenCalledWith(
      expect.objectContaining({
        customer_id: 'customer-id',
        receiver_name: 'Jane Doe',
        address_line1: '1 Test Street',
      }),
      tx,
    );
    expect(repository.createOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        order_code: 'VNT000001',
        invoice_number: null,
        invoice_issued_at: null,
        customer_id: 'customer-id',
        address_id: 'address-id',
        status: order_status.PENDING,
        source: order_source.ADMIN,
        created_by_id: 'staff-id',
        tax_mode: tax_mode.INCLUDED,
      }),
      tx,
    );

    const data = repository.createOrder.mock.calls[0][0];
    expect(data.payments.create[0]).toEqual(
      expect.objectContaining({
        status: payment_status.PENDING,
        payment_method: payment_method.STRIPE,
      }),
    );
    expect(data.payments.create[0].amount.toString()).toBe('235');
    expect(data.subtotal.toString()).toBe('240');
    expect(data.discount_amount.toString()).toBe('10');
    expect(data.shipping_fee.toString()).toBe('5');
    expect(data.total_amount.toString()).toBe('235');
    expect(data.vat_enabled).toBe(true);
    expect(data.vat_amount.toString()).toBe('39.17');
    expect(data.created_at).toBeUndefined();
    expect(data.items.create).toHaveLength(1);
    expect(data.items.create[0]).toEqual(
      expect.objectContaining({
        product_id: 'product-id',
        position: 0,
        line_note: 'Promotional bundle',
        name: 'Desk',
        sku: 'DESK-001',
        tax_category_id: 'tax-standard',
        tax_category_code: 'STANDARD',
        tax_category_name: 'Standard VAT',
        tax_label: 'VAT',
      }),
    );
    expect(data.items.create[0].unit_price.toString()).toBe('120');
    expect(data.items.create[0].total_price.toString()).toBe('240');
    expect(data.items.create[0].tax_rate.toString()).toBe('20');
    expect(notificationService.sendOrderPaymentLink).toHaveBeenCalledWith(
      'order-id',
      'https://checkout.stripe.test/cs_new',
      'cs_new',
    );
    expect(
      notificationService.sendAdminCreatedOrderConfirmation,
    ).not.toHaveBeenCalled();
    expect(
      invoiceNumberAllocator.issueForOrderWithTransaction,
    ).not.toHaveBeenCalled();
  });

  it('persists duplicate product lines with independent prices, notes and positions', async () => {
    const repository = buildRepository();
    const useCase = new CreateAdminOrderUseCase(
      repository as any,
      {
        generateOrderCode: jest.fn().mockResolvedValue('VNT000002'),
      } as any,
      buildNotificationService() as any,
      buildPaymentLinkUseCase() as any,
      buildInvoiceNumberAllocator() as any,
    );

    await useCase.execute(
      buildDto({
        discount_amount: 0,
        shipping_fee: 0,
        items: [
          {
            product_id: 'product-id',
            variant_id: null,
            quantity: 1,
            unit_price: 120,
          },
          {
            product_id: 'product-id',
            variant_id: null,
            quantity: 1,
            unit_price: 0,
            line_note: 'Free promotional item',
          },
        ],
      }) as any,
      actor as any,
    );

    const items = repository.createOrder.mock.calls[0][0].items.create;
    expect(items).toHaveLength(2);
    expect(items[0]).toEqual(
      expect.objectContaining({
        product_id: 'product-id',
        position: 0,
        line_note: null,
        quantity: 1,
      }),
    );
    expect(items[0].unit_price.toString()).toBe('120');
    expect(items[1]).toEqual(
      expect.objectContaining({
        product_id: 'product-id',
        position: 1,
        line_note: 'Free promotional item',
        quantity: 1,
      }),
    );
    expect(items[1].unit_price.toString()).toBe('0');
    expect(items[1].total_price.toString()).toBe('0');
  });

  it('uses the provided create date when creating an admin order', async () => {
    const repository = buildRepository();
    const useCase = new CreateAdminOrderUseCase(
      repository as any,
      {
        generateOrderCode: jest.fn().mockResolvedValue('VNT000004'),
      } as any,
      buildNotificationService() as any,
      buildPaymentLinkUseCase() as any,
      buildInvoiceNumberAllocator() as any,
    );
    const createdAt = new Date('2026-06-01T09:30:00.000Z');

    await useCase.execute(
      buildDto({ created_at: createdAt }) as any,
      actor as any,
    );

    expect(repository.createOrder.mock.calls[0][0]).toEqual(
      expect.objectContaining({ created_at: createdAt }),
    );
  });

  it('calculates admin order VAT from grand total including shipping', async () => {
    const repository = buildRepository();
    const useCase = new CreateAdminOrderUseCase(
      repository as any,
      {
        generateOrderCode: jest.fn().mockResolvedValue('VNT000005'),
      } as any,
      buildNotificationService() as any,
      buildPaymentLinkUseCase() as any,
      buildInvoiceNumberAllocator() as any,
    );

    await useCase.execute(
      buildDto({
        discount_amount: 0,
        shipping_fee: 5,
        items: [
          {
            product_id: 'product-id',
            variant_id: null,
            quantity: 1,
            unit_price: 18,
          },
        ],
      }) as any,
      actor as any,
    );

    const data = repository.createOrder.mock.calls[0][0];
    expect(data.subtotal.toString()).toBe('18');
    expect(data.shipping_fee.toString()).toBe('5');
    expect(data.total_amount.toString()).toBe('23');
    expect(data.vat_rate.toString()).toBe('20');
    expect(data.vat_amount.toString()).toBe('3.83');
  });

  it('creates a paid cash payment for a structured single payment', async () => {
    const repository = buildRepository();
    const invoiceNumberAllocator = buildInvoiceNumberAllocator();
    const useCase = new CreateAdminOrderUseCase(
      repository as any,
      {
        generateOrderCode: jest.fn().mockResolvedValue('VNT000009'),
      } as any,
      buildNotificationService() as any,
      buildPaymentLinkUseCase() as any,
      invoiceNumberAllocator as any,
    );

    await useCase.execute(
      buildDto({ payment: { type: 'CASH' } }) as any,
      actor as any,
    );

    expect(repository.createOrder.mock.calls[0][0].payments.create).toEqual([
      expect.objectContaining({
        payment_method: payment_method.CASH,
        status: payment_status.PAID,
        paid_at: expect.any(Date),
      }),
    ]);
    expect(
      invoiceNumberAllocator.issueForOrderWithTransaction,
    ).toHaveBeenCalledWith('order-id', tx);
  });

  it('creates one paid payment per mixed allocation', async () => {
    const repository = buildRepository();
    const invoiceNumberAllocator = buildInvoiceNumberAllocator();
    const useCase = new CreateAdminOrderUseCase(
      repository as any,
      {
        generateOrderCode: jest.fn().mockResolvedValue('VNT000010'),
      } as any,
      buildNotificationService() as any,
      buildPaymentLinkUseCase() as any,
      invoiceNumberAllocator as any,
    );

    await useCase.execute(
      buildDto({
        payment: {
          type: 'MIXED',
          allocations: [
            { method: 'CASH', amount: 35 },
            { method: 'CARD', amount: 100 },
            { method: 'BANK_TRANSFER', amount: 100 },
          ],
        },
      }) as any,
      actor as any,
    );

    const payments = repository.createOrder.mock.calls[0][0].payments.create;
    expect(payments).toHaveLength(3);
    expect(payments.map((payment) => payment.payment_method)).toEqual([
      payment_method.CASH,
      payment_method.CARD,
      payment_method.BANK_TRANSFER,
    ]);
    expect(
      payments.every((payment) => payment.status === payment_status.PAID),
    ).toBe(true);
    expect(
      payments.reduce((sum, payment) => sum + Number(payment.amount), 0),
    ).toBe(235);
    expect(
      invoiceNumberAllocator.issueForOrderWithTransaction,
    ).toHaveBeenCalledWith('order-id', tx);
  });

  it('rejects mixed allocations that do not equal the order total', async () => {
    const repository = buildRepository();
    const useCase = new CreateAdminOrderUseCase(
      repository as any,
      {
        generateOrderCode: jest.fn().mockResolvedValue('VNT000011'),
      } as any,
      buildNotificationService() as any,
      buildPaymentLinkUseCase() as any,
      buildInvoiceNumberAllocator() as any,
    );

    await expect(
      useCase.execute(
        buildDto({
          payment: {
            type: 'MIXED',
            allocations: [
              { method: 'CASH', amount: 20 },
              { method: 'CARD', amount: 20 },
            ],
          },
        }) as any,
        actor as any,
      ),
    ).rejects.toThrow('Mixed payment allocations must equal the order total');

    expect(repository.createOrder).not.toHaveBeenCalled();
  });

  it('uses a custom invoice number when one is supplied', async () => {
    const repository = buildRepository();
    const generateOrderCodeUseCase = {
      generateOrderCode: jest.fn().mockResolvedValue('VNT000006'),
    };
    const invoiceNumberAllocator = buildInvoiceNumberAllocator();
    const useCase = new CreateAdminOrderUseCase(
      repository as any,
      generateOrderCodeUseCase as any,
      buildNotificationService() as any,
      buildPaymentLinkUseCase() as any,
      invoiceNumberAllocator as any,
    );

    await useCase.execute(
      buildDto({ invoice_number: ' abc-2026-00006 ' }) as any,
      actor as any,
    );

    expect(repository.createOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        order_code: 'VNT000006',
        invoice_number: 'ABC-2026-00006',
        invoice_issued_at: expect.any(Date),
      }),
      tx,
    );
    expect(repository.createInvoiceNumberChange).toHaveBeenCalledWith(
      {
        order_id: 'order-id',
        previous_number: null,
        new_number: 'ABC-2026-00006',
        reason: 'Invoice number manually issued during admin order creation',
        changed_by_id: 'staff-id',
      },
      tx,
    );
    expect(
      generateOrderCodeUseCase.generateOrderCode.mock.invocationCallOrder[0],
    ).toBeLessThan(
      invoiceNumberAllocator.syncSequenceWithInvoiceNumberWithTransaction.mock
        .invocationCallOrder[0],
    );
    expect(
      invoiceNumberAllocator.syncSequenceWithInvoiceNumberWithTransaction,
    ).toHaveBeenCalledWith('ABC-2026-00006', tx);
  });

  it('allows a canonical manual invoice with a different prefix from the allocated order code', async () => {
    const repository = buildRepository();
    const invoiceNumberAllocator = buildInvoiceNumberAllocator();
    const useCase = new CreateAdminOrderUseCase(
      repository as any,
      {
        generateOrderCode: jest.fn().mockResolvedValue('VNT000006'),
      } as any,
      buildNotificationService() as any,
      buildPaymentLinkUseCase() as any,
      invoiceNumberAllocator as any,
    );

    await expect(
      useCase.execute(
        buildDto({
          fulfillment_method: fulfillment_method.PICKUP,
          payment: { type: 'CASH' },
          invoice_number: 'ORD000006',
        }) as any,
        actor as any,
      ),
    ).resolves.toBeDefined();

    expect(repository.createOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        order_code: 'VNT000006',
        invoice_number: 'ORD000006',
      }),
      tx,
    );
    expect(
      invoiceNumberAllocator.syncSequenceWithInvoiceNumberWithTransaction,
    ).toHaveBeenCalledWith('ORD000006', tx);
  });

  it('rejects an invoice number already used by another order', async () => {
    const repository = buildRepository({
      findByInvoiceNumber: jest
        .fn()
        .mockResolvedValue({ id: 'existing-order' }),
    });
    const useCase = new CreateAdminOrderUseCase(
      repository as any,
      {
        generateOrderCode: jest.fn().mockResolvedValue('VNT000007'),
      } as any,
      buildNotificationService() as any,
      buildPaymentLinkUseCase() as any,
      buildInvoiceNumberAllocator() as any,
    );

    await expect(
      useCase.execute(
        buildDto({ invoice_number: 'ORD-EXISTING' }) as any,
        actor as any,
      ),
    ).rejects.toBeInstanceOf(ConflictError);

    expect(repository.createOrder).not.toHaveBeenCalled();
  });

  it('returns a conflict when invoice uniqueness is lost during creation', async () => {
    const repository = buildRepository({
      transaction: jest.fn().mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
          code: 'P2002',
          clientVersion: 'test',
          meta: { target: ['invoice_number'] },
        }),
      ),
    });
    const useCase = new CreateAdminOrderUseCase(
      repository as any,
      {
        generateOrderCode: jest.fn().mockResolvedValue('VNT000008'),
      } as any,
      buildNotificationService() as any,
      buildPaymentLinkUseCase() as any,
      buildInvoiceNumberAllocator() as any,
    );

    await expect(
      useCase.execute(
        buildDto({ invoice_number: 'ORD-CONCURRENT' }) as any,
        actor as any,
      ),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('uses an existing customer address when address_id is supplied', async () => {
    const repository = buildRepository({
      findCustomerAddress: jest
        .fn()
        .mockResolvedValue({ id: 'existing-address-id' }),
    });
    const useCase = new CreateAdminOrderUseCase(
      repository as any,
      {
        generateOrderCode: jest.fn().mockResolvedValue('VNT000002'),
      } as any,
      buildNotificationService() as any,
      buildPaymentLinkUseCase() as any,
      buildInvoiceNumberAllocator() as any,
    );

    await useCase.execute(
      buildDto({
        address_id: 'existing-address-id',
        save_address: false,
      }) as any,
      actor as any,
    );

    expect(repository.findCustomerAddress).toHaveBeenCalledWith(
      'customer-id',
      'existing-address-id',
      tx,
    );
    expect(repository.createAddress).not.toHaveBeenCalled();
    expect(repository.createOrder.mock.calls[0][0].address_id).toBe(
      'existing-address-id',
    );
  });

  it('still returns the created order when confirmation email queueing fails', async () => {
    const repository = buildRepository();
    const notificationService = {
      sendAdminCreatedOrderConfirmation: jest
        .fn()
        .mockRejectedValue(new Error('Email queue unavailable')),
    };
    const useCase = new CreateAdminOrderUseCase(
      repository as any,
      {
        generateOrderCode: jest.fn().mockResolvedValue('VNT000005'),
      } as any,
      notificationService as any,
      buildPaymentLinkUseCase() as any,
      buildInvoiceNumberAllocator() as any,
    );

    const result = await useCase.execute(buildDto() as any, actor as any);

    expect(result.order_code).toBe('VNT000001');
    expect(
      notificationService.sendAdminCreatedOrderConfirmation,
    ).toHaveBeenCalledWith('order-id');
    expect(repository.findDetailsByCode).toHaveBeenCalledWith('VNT000005');
  });

  it('rejects missing customers or catalog products', async () => {
    const missingCustomerNotificationService = buildNotificationService();
    await expect(
      new CreateAdminOrderUseCase(
        buildRepository({
          findCustomerForOrder: jest.fn().mockResolvedValue(null),
        }) as any,
        {
          generateOrderCode: jest.fn().mockResolvedValue('VNT000003'),
        } as any,
        missingCustomerNotificationService as any,
        buildPaymentLinkUseCase() as any,
        buildInvoiceNumberAllocator() as any,
      ).execute(buildDto() as any, actor as any),
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(
      missingCustomerNotificationService.sendAdminCreatedOrderConfirmation,
    ).not.toHaveBeenCalled();

    const missingProductNotificationService = buildNotificationService();
    await expect(
      new CreateAdminOrderUseCase(
        buildRepository({
          findOrderProducts: jest.fn().mockResolvedValue([]),
        }) as any,
        {
          generateOrderCode: jest.fn().mockResolvedValue('VNT000004'),
        } as any,
        missingProductNotificationService as any,
        buildPaymentLinkUseCase() as any,
        buildInvoiceNumberAllocator() as any,
      ).execute(buildDto() as any, actor as any),
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(
      missingProductNotificationService.sendAdminCreatedOrderConfirmation,
    ).not.toHaveBeenCalled();
  });
});
