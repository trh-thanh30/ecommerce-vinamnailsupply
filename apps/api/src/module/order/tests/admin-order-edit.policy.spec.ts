import {
  order_refund_summary_status,
  order_status,
  payment_method,
  payment_status,
} from '@prisma/client';
import { getAdminOrderEditCapability } from '../helpers/admin-order-edit.policy';

describe('getAdminOrderEditCapability', () => {
  const baseOrder = {
    status: order_status.PENDING,
    refund_status: order_refund_summary_status.NONE,
    invoice_number: null,
    payments: [],
  };

  it('allows full editing for a pending order', () => {
    const result = getAdminOrderEditCapability(baseOrder);

    expect(result.can_edit).toBe(true);
    expect(result.editable_fields).toEqual(
      expect.arrayContaining([
        'items',
        'discount_amount',
        'shipping_address',
        'created_at',
        'payment_method',
      ]),
    );
    expect(result.impacts).toEqual({
      inventory: false,
      payment: false,
      invoice: false,
    });
  });

  it('locks payment method for a mixed payment while keeping the order date editable', () => {
    const result = getAdminOrderEditCapability({
      ...baseOrder,
      payments: [
        {
          status: payment_status.PAID,
          payment_method: payment_method.CASH,
          group_ref: 'mix-1',
        },
        {
          status: payment_status.PAID,
          payment_method: payment_method.CARD,
          group_ref: 'mix-1',
        },
      ],
    });

    expect(result.editable_fields).not.toContain('payment_method');
    expect(result.editable_fields).toContain('created_at');
  });

  it('allows correcting a delivered manual payment method but not a refunded one', () => {
    const order = {
      ...baseOrder,
      status: order_status.DELIVERED,
      payments: [
        { status: payment_status.PAID, payment_method: payment_method.CASH },
      ],
    };

    expect(getAdminOrderEditCapability(order).editable_fields).toContain(
      'payment_method',
    );
    expect(
      getAdminOrderEditCapability({
        ...order,
        refund_status: order_refund_summary_status.PARTIALLY_REFUNDED,
      }).editable_fields,
    ).not.toContain('payment_method');
  });

  it('reports potential reconciliation impacts', () => {
    const result = getAdminOrderEditCapability({
      ...baseOrder,
      status: order_status.PROCESSING,
      invoice_number: 'ORD000001',
      payments: [{ status: payment_status.PAID }],
    });

    expect(result.impacts).toEqual({
      inventory: true,
      payment: true,
      invoice: true,
    });
    expect(result.warnings).toHaveLength(3);
  });

  it.each([order_status.SHIPPING, order_status.DELIVERED])(
    'limits commercial fields for %s orders',
    (status) => {
      const result = getAdminOrderEditCapability({ ...baseOrder, status });

      expect(result.can_edit).toBe(true);
      expect(result.editable_fields).toEqual(
        expect.arrayContaining([
          'customer_id',
          'address_id',
          'shipping_address',
        ]),
      );
      expect(result.editable_fields).not.toContain('items');
    },
  );

  it('limits commercial fields when the order has a refund', () => {
    const result = getAdminOrderEditCapability({
      ...baseOrder,
      refund_status: order_refund_summary_status.PARTIALLY_REFUNDED,
    });

    expect(result.can_edit).toBe(true);
    expect(result.editable_fields).toEqual(
      expect.arrayContaining(['customer_id', 'address_id']),
    );
    expect(result.editable_fields).not.toContain('items');
    expect(result.warnings[0]).toContain('Refunded orders');
  });

  it('blocks cancelled orders until cancellation is undone', () => {
    const result = getAdminOrderEditCapability({
      ...baseOrder,
      status: order_status.CANCELLED,
    });

    expect(result).toEqual(
      expect.objectContaining({
        can_edit: false,
        blocked_reason: 'Undo cancellation before editing this order.',
        editable_fields: [],
      }),
    );
  });
});
