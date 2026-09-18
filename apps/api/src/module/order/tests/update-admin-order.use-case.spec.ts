import {
  order_refund_summary_status,
  order_status,
  payment_method,
  payment_status,
} from '@prisma/client';
import { ValidationPipe } from '@nestjs/common';
import { BadRequestError, ConflictError } from 'app/common/response';
import { UpdateAdminOrderUseCase } from '../use-cases/update-admin-order.use-case';
import { UpdateAdminOrderDto } from '../dto/update-admin-order.dto';

const tx = { transaction: true };
const actor = {
  id: 'admin-id',
  email: 'admin@example.com',
  full_name: 'Admin User',
};

const currentOrder = {
  id: 'order-id',
  order_code: 'ORD000001',
  status: order_status.PENDING,
  refund_status: order_refund_summary_status.NONE,
  updated_at: new Date('2026-08-22T10:00:00.000Z'),
  created_at: new Date('2026-08-10T10:00:00.000Z'),
  fulfillment_method: 'SHIPPING',
  metadata: { invoiceEmail: { status: 'SENT' } },
  invoice_number: null,
  customer_id: '11111111-1111-4111-8111-111111111111',
  address_id: '22222222-2222-4222-8222-222222222222',
  receiver_name: 'Jane',
  email: 'jane@example.com',
  receiver_phone: '07000000000',
  shipping_address: 'Old address',
  zip_code: 'OLD 1AA',
  discount_amount: 0,
  shipping_fee: 0,
  subtotal: 10,
  vat_amount: 2,
  total_amount: 10,
  note: null,
  items: [
    {
      id: 'item-id',
      product_id: '33333333-3333-4333-8333-333333333333',
      variant_id: null,
      combo_id: null,
      name: 'Gel polish',
      quantity: 1,
      unit_price: 10,
      line_note: null,
    },
  ],
  payments: [],
};

const baseDto = {
  expected_updated_at: '2026-08-22T10:00:00.000Z',
  edit_reason: 'Customer requested a correction',
};

function buildDependencies(order: Record<string, unknown> = currentOrder) {
  const repository = {
    transaction: jest.fn((callback) => callback(tx)),
    findDetailsByCodeForUpdate: jest.fn().mockResolvedValue(order),
    findDetailsById: jest.fn().mockResolvedValue({ ...order, updated: true }),
    findCustomerForOrder: jest.fn(),
    findCustomerAddress: jest.fn(),
    replaceOrderItems: jest.fn(),
    updateEditableOrder: jest.fn().mockResolvedValue({ id: order.id }),
    updatePayment: jest.fn(),
    createPayment: jest.fn(),
  };
  const calculator = {
    calculateEdit: jest.fn(),
    calculateSnapshotPricing: jest.fn(),
  };
  const inventoryReconciliation = {
    reconcile: jest.fn(),
  };
  const paymentReconciliation = {
    reconcile: jest.fn(),
  };
  const useCase = new UpdateAdminOrderUseCase(
    repository as never,
    calculator as never,
    inventoryReconciliation as never,
    paymentReconciliation as never,
  );

  return {
    useCase,
    repository,
    calculator,
    inventoryReconciliation,
    paymentReconciliation,
  };
}

describe('UpdateAdminOrderUseCase', () => {
  it('updates the existing manual payment method and marks an issued invoice stale', async () => {
    const order = {
      ...currentOrder,
      invoice_number: 'INV000001',
      payments: [
        {
          id: 'payment-id',
          status: payment_status.PAID,
          payment_method: payment_method.CASH,
          group_ref: null,
        },
      ],
    };
    const { useCase, repository } = buildDependencies(order);

    await useCase.execute(
      'ORD000001',
      { ...baseDto, payment_method: payment_method.CARD },
      actor as never,
    );

    expect(repository.updatePayment).toHaveBeenCalledWith(
      'payment-id',
      { payment_method: payment_method.CARD },
      tx,
    );
    expect(repository.updateEditableOrder.mock.calls[0][1].metadata).toEqual(
      expect.objectContaining({
        invoiceCorrection: expect.objectContaining({
          changedFields: ['payment_method'],
        }),
        editHistory: expect.arrayContaining([
          expect.objectContaining({ type: 'PAYMENT_METHOD' }),
        ]),
      }),
    );
  });

  it('updates the order date used on the invoice without changing its issue timestamp', async () => {
    const order = {
      ...currentOrder,
      invoice_number: 'INV000001',
      invoice_issued_at: new Date('2026-08-20T00:00:00.000Z'),
    };
    const { useCase, repository } = buildDependencies(order);

    await useCase.execute(
      'ORD000001',
      { ...baseDto, created_at: '2026-08-15T10:00:00.000Z' },
      actor as never,
    );

    const update = repository.updateEditableOrder.mock.calls[0][1];
    expect(update.created_at).toEqual(new Date('2026-08-15T10:00:00.000Z'));
    expect(update).not.toHaveProperty('invoice_issued_at');
    expect(update.metadata.invoiceCorrection).toEqual(
      expect.objectContaining({ changedFields: ['created_at'] }),
    );
  });

  it('blocks changing a Stripe payment through order edit', async () => {
    const order = {
      ...currentOrder,
      payments: [
        {
          id: 'payment-id',
          status: payment_status.PENDING,
          payment_method: payment_method.STRIPE,
          payment_intent_id: 'pi_123',
        },
      ],
    };
    const { useCase, repository } = buildDependencies(order);

    await expect(
      useCase.execute(
        'ORD000001',
        { ...baseDto, payment_method: payment_method.CASH },
        actor as never,
      ),
    ).rejects.toMatchObject({ code: 'ORDER_EDIT_FIELDS_BLOCKED' });
    expect(repository.updatePayment).not.toHaveBeenCalled();
  });

  it('creates a pending manual payment when the order has no payment record', async () => {
    const { useCase, repository } = buildDependencies();

    await useCase.execute(
      'ORD000001',
      { ...baseDto, payment_method: payment_method.BANK_TRANSFER },
      actor as never,
    );

    expect(repository.createPayment).toHaveBeenCalledWith(
      expect.objectContaining({
        order_id: 'order-id',
        status: payment_status.PENDING,
        payment_method: payment_method.BANK_TRANSFER,
      }),
      tx,
    );
    expect(Number(repository.createPayment.mock.calls[0][0].amount)).toBe(10);
  });
  it('rejects a stale expected_updated_at inside the transaction', async () => {
    const { useCase, repository } = buildDependencies();

    await expect(
      useCase.execute(
        'ORD000001',
        {
          ...baseDto,
          expected_updated_at: '2026-08-22T09:59:59.000Z',
          note: 'Updated note',
        },
        actor as never,
      ),
    ).rejects.toMatchObject<Partial<ConflictError>>({
      code: 'ORDER_EDIT_CONFLICT',
    });
    expect(repository.updateEditableOrder).not.toHaveBeenCalled();
  });

  it('updates snapshot fields and appends audit metadata atomically', async () => {
    const { useCase, repository, calculator } = buildDependencies();

    await useCase.execute(
      'ORD000001',
      { ...baseDto, receiver_name: 'Updated Jane' },
      actor as never,
    );

    expect(repository.updateEditableOrder).toHaveBeenCalledWith(
      'order-id',
      expect.objectContaining({
        receiver_name: 'Updated Jane',
        metadata: expect.objectContaining({
          invoiceEmail: { status: 'SENT' },
          editHistory: [
            expect.objectContaining({
              type: 'CUSTOMER_INFO',
              actor: { userId: 'admin-id', displayName: 'Admin User' },
            }),
          ],
        }),
      }),
      tx,
    );
    expect(calculator.calculateEdit).not.toHaveBeenCalled();
  });

  it('marks a sent invoice stale when an invoice field changes after issuance', async () => {
    const issuedOrder = {
      ...currentOrder,
      invoice_number: 'INV000001',
      invoice_issued_at: new Date('2026-08-20T00:00:00.000Z'),
      metadata: {
        source: 'admin',
        invoiceEmail: {
          status: 'SENT',
          trackingId: 'old-tracking-id',
          lastQueuedAt: '2026-08-20T01:00:00.000Z',
          lastSentAt: '2026-08-20T01:00:01.000Z',
          invoiceNumber: 'INV000001',
          lastQueuedBy: {
            userId: 'previous-admin',
            displayName: 'Previous Admin',
          },
          recipient: 'jane@example.com',
        },
      },
    };
    const { useCase, repository } = buildDependencies(issuedOrder);

    await useCase.execute(
      'ORD000001',
      { ...baseDto, receiver_name: 'Updated Jane' },
      actor as never,
    );

    const updateData = repository.updateEditableOrder.mock.calls[0][1];
    expect(updateData).not.toHaveProperty('invoice_number');
    expect(updateData).not.toHaveProperty('invoice_issued_at');
    expect(updateData.metadata).toEqual(
      expect.objectContaining({
        source: 'admin',
        invoiceEmail: expect.objectContaining({
          status: 'STALE',
          invoiceNumber: 'INV000001',
          staleAt: expect.any(String),
          staleReason: 'ORDER_EDITED_AFTER_INVOICE_ISSUED',
        }),
        invoiceCorrection: expect.objectContaining({
          revisionId: expect.any(String),
          invoiceNumber: 'INV000001',
          reason: baseDto.edit_reason,
          changedFields: ['receiver_name'],
        }),
        editHistory: expect.arrayContaining([
          expect.objectContaining({ type: 'CUSTOMER_INFO' }),
          expect.objectContaining({ type: 'INVOICE_CORRECTION' }),
        ]),
      }),
    );
    expect(updateData.metadata.invoiceEmail).not.toHaveProperty('trackingId');
  });

  it('does not require an invoice correction for an internal note-only edit', async () => {
    const issuedOrder = {
      ...currentOrder,
      invoice_number: 'INV000001',
      invoice_issued_at: new Date('2026-08-20T00:00:00.000Z'),
      metadata: {
        invoiceEmail: {
          status: 'SENT',
          trackingId: 'current-tracking-id',
          lastQueuedAt: '2026-08-20T01:00:00.000Z',
          invoiceNumber: 'INV000001',
          lastQueuedBy: {
            userId: 'previous-admin',
            displayName: 'Previous Admin',
          },
          recipient: 'jane@example.com',
        },
      },
    };
    const { useCase, repository } = buildDependencies(issuedOrder);

    await useCase.execute(
      'ORD000001',
      { ...baseDto, note: 'Warehouse-only note' },
      actor as never,
    );

    const metadata = repository.updateEditableOrder.mock.calls[0][1].metadata;
    expect(metadata.invoiceEmail).toEqual(issuedOrder.metadata.invoiceEmail);
    expect(metadata).not.toHaveProperty('invoiceCorrection');
    expect(metadata.editHistory).toEqual([
      expect.objectContaining({ type: 'ORDER_NOTE' }),
    ]);
  });

  it('does not clear omitted fields from a ValidationPipe-transformed PATCH', async () => {
    const { useCase, repository, calculator } = buildDependencies();
    const dto = await new ValidationPipe({
      transform: true,
      whitelist: true,
    }).transform(
      {
        ...baseDto,
        note: 'Updated note',
      },
      { type: 'body', metatype: UpdateAdminOrderDto },
    );

    await useCase.execute('ORD000001', dto, actor as never);

    expect(repository.findCustomerForOrder).not.toHaveBeenCalled();
    expect(repository.findCustomerAddress).not.toHaveBeenCalled();
    expect(calculator.calculateEdit).not.toHaveBeenCalled();
    const updateData = repository.updateEditableOrder.mock.calls[0][1];
    expect(updateData).toEqual(
      expect.objectContaining({ note: 'Updated note' }),
    );
    expect(updateData).not.toHaveProperty('customer_id');
    expect(updateData).not.toHaveProperty('address_id');
    expect(updateData).not.toHaveProperty('discount_amount');
    expect(updateData).not.toHaveProperty('shipping_fee');
  });

  it('preserves explicit null as a customer and address unlink operation', async () => {
    const { useCase, repository } = buildDependencies();
    const dto = await new ValidationPipe({
      transform: true,
      whitelist: true,
    }).transform(
      {
        ...baseDto,
        customer_id: null,
        address_id: null,
      },
      { type: 'body', metatype: UpdateAdminOrderDto },
    );

    await useCase.execute('ORD000001', dto, actor as never);

    expect(repository.findCustomerForOrder).not.toHaveBeenCalled();
    expect(repository.findCustomerAddress).not.toHaveBeenCalled();
    expect(repository.updateEditableOrder).toHaveBeenCalledWith(
      'order-id',
      expect.objectContaining({ customer_id: null, address_id: null }),
      tx,
    );
  });

  it('rejects item changes when the lifecycle only permits limited edits', async () => {
    const { useCase, repository } = buildDependencies({
      ...currentOrder,
      status: order_status.DELIVERED,
    });

    await expect(
      useCase.execute(
        'ORD000001',
        {
          ...baseDto,
          items: [
            {
              order_item_id: 'item-id',
              product_id: '33333333-3333-4333-8333-333333333333',
              quantity: 2,
              unit_price: 10,
            },
          ],
        },
        actor as never,
      ),
    ).rejects.toMatchObject<Partial<BadRequestError>>({
      code: 'ORDER_EDIT_FIELDS_BLOCKED',
    });
    expect(repository.updateEditableOrder).not.toHaveBeenCalled();
  });

  it('recalculates lines and reconciles processed stock in one transaction', async () => {
    const paidOrder = {
      ...currentOrder,
      status: order_status.PROCESSING,
      invoice_number: 'ORD000001',
      payments: [{ status: payment_status.PAID }],
    };
    const {
      useCase,
      repository,
      calculator,
      inventoryReconciliation,
      paymentReconciliation,
    } = buildDependencies(paidOrder);
    const requestedItems = [
      {
        order_item_id: 'item-id',
        product_id: '33333333-3333-4333-8333-333333333333',
        quantity: 2,
        unit_price: 9,
        line_note: 'Promo line',
      },
    ];
    const calculation = {
      subtotal: 18,
      discountAmount: 1,
      shippingFee: 2,
      vatEnabled: true,
      vatRate: 20,
      vatAmount: 3.17,
      totalAmount: 19,
      items: [
        {
          productId: requestedItems[0].product_id,
          variantId: null,
          name: 'Gel polish',
          sku: 'GEL-1',
          attributes: {},
          imageUrl: null,
          unitPrice: 9,
          quantity: 2,
          totalPrice: 18,
          lineNote: 'Promo line',
          taxCategoryId: null,
          taxCategoryCode: null,
          taxCategoryName: null,
          taxRate: 20,
          taxAmount: 3,
          taxLabel: 'VAT',
        },
      ],
    };
    calculator.calculateEdit.mockResolvedValue(calculation);
    inventoryReconciliation.reconcile.mockResolvedValue({
      adjustedLineCount: 1,
      inventoryDeltaUnits: 1,
    });
    paymentReconciliation.reconcile.mockResolvedValue({
      previousOrderTotal: 10,
      nextOrderTotal: 19,
      paidAmount: 10,
      previousAllocatedAmount: 10,
      nextAllocatedAmount: 10,
      balanceBefore: 0,
      balanceAfter: 9,
      pendingPaymentUpdated: false,
      paymentLinkInvalidated: false,
    });

    await useCase.execute(
      'ORD000001',
      {
        ...baseDto,
        items: requestedItems,
        discount_amount: 1,
        shipping_fee: 2,
      },
      actor as never,
    );

    expect(calculator.calculateEdit).toHaveBeenCalledWith(
      expect.objectContaining({
        items: requestedItems,
        discount_amount: 1,
        shipping_fee: 2,
      }),
      tx,
    );
    expect(inventoryReconciliation.reconcile).toHaveBeenCalledWith(
      paidOrder,
      calculation.items,
      actor,
      tx,
    );
    expect(paymentReconciliation.reconcile).toHaveBeenCalledWith(
      paidOrder,
      19,
      tx,
    );
    expect(repository.replaceOrderItems).toHaveBeenCalledWith(
      'order-id',
      requestedItems,
      calculation.items,
      tx,
    );
    expect(repository.updateEditableOrder).toHaveBeenCalledWith(
      'order-id',
      expect.objectContaining({
        total_amount: expect.anything(),
        metadata: expect.objectContaining({
          editHistory: expect.arrayContaining([
            expect.objectContaining({ type: 'INVENTORY_RECONCILIATION' }),
            expect.objectContaining({ type: 'PAYMENT_RECONCILIATION' }),
          ]),
        }),
      }),
      tx,
    );

    const updateData = repository.updateEditableOrder.mock.calls[0][1];
    const editHistory = updateData.metadata.editHistory;
    expect(
      new Set(
        editHistory.map((entry: { createdAt: string }) => entry.createdAt),
      ).size,
    ).toBe(1);
    const orderItemsEntry = editHistory.find(
      (entry: { type: string }) => entry.type === 'ORDER_ITEMS',
    );
    expect(JSON.parse(orderItemsEntry.changes.items.before)).toEqual([
      expect.objectContaining({
        name: 'Gel polish',
        quantity: 1,
        unit_price: 10,
      }),
    ]);
    expect(JSON.parse(orderItemsEntry.changes.items.after)).toEqual([
      expect.objectContaining({
        name: 'Gel polish',
        sku: 'GEL-1',
        quantity: 2,
        unit_price: 9,
      }),
    ]);
  });

  it('does not reconcile payment when a commercial edit keeps the same total', async () => {
    const paidOrder = {
      ...currentOrder,
      payments: [{ status: payment_status.PAID }],
    };
    const { useCase, calculator, paymentReconciliation } =
      buildDependencies(paidOrder);
    calculator.calculateEdit.mockResolvedValue({
      subtotal: 10,
      discountAmount: 0,
      shippingFee: 0,
      vatEnabled: false,
      vatRate: 0,
      vatAmount: 2,
      totalAmount: 10,
      items: [
        {
          productId: currentOrder.items[0].product_id,
          variantId: null,
          name: 'Gel polish',
          sku: null,
          attributes: {},
          imageUrl: null,
          unitPrice: 10,
          quantity: 1,
          totalPrice: 10,
          lineNote: 'Updated note',
          taxCategoryId: null,
          taxCategoryCode: null,
          taxCategoryName: null,
          taxRate: 0,
          taxAmount: 0,
          taxLabel: 'VAT',
        },
      ],
    });

    await useCase.execute(
      'ORD000001',
      {
        ...baseDto,
        items: [
          {
            order_item_id: 'item-id',
            product_id: currentOrder.items[0].product_id,
            quantity: 1,
            unit_price: 10,
            line_note: 'Updated note',
          },
        ],
      },
      actor as never,
    );

    expect(paymentReconciliation.reconcile).not.toHaveBeenCalled();
  });

  it('reprices stored snapshots without replacing order items when only pricing changes', async () => {
    const comboOrder = {
      ...currentOrder,
      items: [
        {
          ...currentOrder.items[0],
          product_id: null,
          combo_id: '44444444-4444-4444-8444-444444444444',
          name: 'Archived combo snapshot',
          tax_rate: 20,
        },
      ],
    };
    const { useCase, repository, calculator } = buildDependencies(comboOrder);
    calculator.calculateSnapshotPricing.mockReturnValue({
      subtotal: 10,
      discountAmount: 1,
      shippingFee: 2,
      vatEnabled: true,
      vatRate: 20,
      vatAmount: 1.83,
      totalAmount: 11,
    });

    await useCase.execute(
      'ORD000001',
      { ...baseDto, discount_amount: 1, shipping_fee: 2 },
      actor as never,
    );

    expect(calculator.calculateSnapshotPricing).toHaveBeenCalledWith({
      items: [{ unit_price: 10, quantity: 1, tax_rate: 20 }],
      discount_amount: 1,
      shipping_fee: 2,
    });
    expect(calculator.calculateEdit).not.toHaveBeenCalled();
    expect(repository.replaceOrderItems).not.toHaveBeenCalled();
    expect(repository.updateEditableOrder).toHaveBeenCalledWith(
      'order-id',
      expect.objectContaining({
        discount_amount: expect.anything(),
        shipping_fee: expect.anything(),
        total_amount: expect.anything(),
      }),
      tx,
    );
  });

  it('does not reconcile stock before the order reaches a stock-processing status', async () => {
    const { useCase, calculator, inventoryReconciliation } =
      buildDependencies();
    calculator.calculateEdit.mockResolvedValue({
      subtotal: 20,
      discountAmount: 0,
      shippingFee: 0,
      vatEnabled: false,
      vatRate: 0,
      vatAmount: 0,
      totalAmount: 20,
      items: [
        {
          productId: '33333333-3333-4333-8333-333333333333',
          variantId: null,
          name: 'Gel polish',
          sku: null,
          attributes: {},
          imageUrl: null,
          unitPrice: 10,
          quantity: 2,
          totalPrice: 20,
          lineNote: null,
          taxCategoryId: null,
          taxCategoryCode: null,
          taxCategoryName: null,
          taxRate: 0,
          taxAmount: 0,
          taxLabel: 'VAT',
        },
      ],
    });

    await useCase.execute(
      'ORD000001',
      {
        ...baseDto,
        items: [
          {
            order_item_id: 'item-id',
            product_id: '33333333-3333-4333-8333-333333333333',
            quantity: 2,
            unit_price: 10,
          },
        ],
      },
      actor as never,
    );

    expect(inventoryReconciliation.reconcile).not.toHaveBeenCalled();
  });

  it('rejects an order_item_id that does not belong to the order', async () => {
    const { useCase, repository } = buildDependencies();

    await expect(
      useCase.execute(
        'ORD000001',
        {
          ...baseDto,
          items: [
            {
              order_item_id: 'another-order-item',
              product_id: '33333333-3333-4333-8333-333333333333',
              quantity: 1,
              unit_price: 10,
            },
          ],
        },
        actor as never,
      ),
    ).rejects.toMatchObject<Partial<BadRequestError>>({
      code: 'ORDER_EDIT_INVALID_ITEM',
    });
    expect(repository.updateEditableOrder).not.toHaveBeenCalled();
  });
});
