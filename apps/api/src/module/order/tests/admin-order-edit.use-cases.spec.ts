import {
  order_refund_summary_status,
  order_status,
  payment_status,
} from '@prisma/client';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { GetAdminOrderEditUseCase } from '../use-cases/get-admin-order-edit.use-case';
import { PreviewAdminOrderEditUseCase } from '../use-cases/preview-admin-order-edit.use-case';

const baseOrder = {
  id: 'order-id',
  order_code: 'ORD000001',
  status: order_status.PENDING,
  refund_status: order_refund_summary_status.NONE,
  invoice_number: null,
  metadata: null,
  discount_amount: 0,
  shipping_fee: 0,
  receiver_name: 'Jane',
  items: [
    {
      id: 'item-id',
      product_id: '11111111-1111-4111-8111-111111111111',
      variant_id: null,
      quantity: 1,
      unit_price: 10,
      line_note: null,
    },
  ],
  payments: [],
};

const basePayload = {
  expected_updated_at: '2026-08-22T10:00:00.000Z',
  edit_reason: 'Customer requested a change',
};

describe('admin order edit use cases', () => {
  it('returns order data with edit capabilities', async () => {
    const repository = {
      findDetailsByCode: jest.fn().mockResolvedValue(baseOrder),
    };
    const useCase = new GetAdminOrderEditUseCase(repository as never);

    const result = await useCase.execute('ORD000001');

    expect(result.order).toEqual(
      expect.objectContaining({ order_code: 'ORD000001' }),
    );
    expect(result.capability).toEqual(
      expect.objectContaining({ can_edit: true, blocked_reason: null }),
    );
  });

  it('returns not found for missing edit data', async () => {
    const repository = {
      findDetailsByCode: jest.fn().mockResolvedValue(null),
    };
    const useCase = new GetAdminOrderEditUseCase(repository as never);

    await expect(useCase.execute('ORD-MISSING')).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });

  it('detects inventory, payment, and invoice impacts for item changes', async () => {
    const repository = {
      findDetailsByCode: jest.fn().mockResolvedValue({
        ...baseOrder,
        status: order_status.PROCESSING,
        invoice_number: 'ORD000001',
        payments: [{ status: payment_status.PAID }],
      }),
    };
    const useCase = new PreviewAdminOrderEditUseCase(repository as never);

    const result = await useCase.execute('ORD000001', {
      ...basePayload,
      items: [
        {
          order_item_id: 'item-id',
          product_id: '11111111-1111-4111-8111-111111111111',
          quantity: 2,
          unit_price: 10,
        },
      ],
    });

    expect(result.changed_fields).toEqual(['items']);
    expect(result.impacts).toEqual({
      inventory: true,
      payment: true,
      invoice: true,
    });
  });

  it('reports invoice impact for issued customer snapshot changes', async () => {
    const repository = {
      findDetailsByCode: jest.fn().mockResolvedValue({
        ...baseOrder,
        invoice_number: 'INV000001',
      }),
    };
    const useCase = new PreviewAdminOrderEditUseCase(repository as never);

    const result = await useCase.execute('ORD000001', {
      ...basePayload,
      receiver_name: 'Updated Jane',
    });

    expect(result.changed_fields).toEqual(['receiver_name']);
    expect(result.impacts.invoice).toBe(true);
  });

  it('rejects commercial fields for delivered orders', async () => {
    const repository = {
      findDetailsByCode: jest.fn().mockResolvedValue({
        ...baseOrder,
        status: order_status.DELIVERED,
      }),
    };
    const useCase = new PreviewAdminOrderEditUseCase(repository as never);

    await expect(
      useCase.execute('ORD000001', {
        ...basePayload,
        discount_amount: 5,
      }),
    ).rejects.toMatchObject<Partial<BadRequestError>>({
      code: 'ORDER_EDIT_FIELDS_BLOCKED',
    });
  });

  it('rejects changes to a cancelled order', async () => {
    const repository = {
      findDetailsByCode: jest.fn().mockResolvedValue({
        ...baseOrder,
        status: order_status.CANCELLED,
      }),
    };
    const useCase = new PreviewAdminOrderEditUseCase(repository as never);

    await expect(
      useCase.execute('ORD000001', {
        ...basePayload,
        receiver_name: 'Updated Jane',
      }),
    ).rejects.toMatchObject<Partial<BadRequestError>>({
      code: 'ORDER_EDIT_BLOCKED',
    });
  });
});
