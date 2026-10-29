import { order_refund_summary_status, order_status } from '@prisma/client';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { OrderAdminRepository } from '../repositories/order-admin.repository';
import { UpdateOrderCustomerInfoUseCase } from '../use-cases/update-order-customer-info.use-case';

type RepositoryMock = {
  transaction: jest.Mock;
  findByCodeForUpdate: jest.Mock;
  updateByCode: jest.Mock;
  findDetailsByCode: jest.Mock;
};

function buildRepository(overrides: Record<string, unknown> = {}) {
  return {
    transaction: jest.fn((callback) => callback({ transaction: true })),
    findByCodeForUpdate: jest.fn().mockResolvedValue({
      id: 'order-id',
      order_code: 'ORD-001',
      status: order_status.PROCESSING,
      refund_status: order_refund_summary_status.NONE,
      metadata: {
        invoiceEmail: { status: 'SENT' },
      },
      receiver_name: 'Old name',
      email: 'old@example.com',
      receiver_phone: '07000000000',
      shipping_address: 'Old address',
      zip_code: 'OLD 1AA',
      note: null,
    }),
    updateByCode: jest.fn().mockResolvedValue({ id: 'order-id' }),
    findDetailsByCode: jest.fn().mockResolvedValue({
      order_code: 'ORD-001',
      receiver_name: 'Jane Doe',
      receiver_phone: '07123456789',
    }),
    ...overrides,
  } as RepositoryMock;
}

const actor = {
  id: 'admin-id',
  email: 'admin@example.com',
  full_name: 'Admin User',
} as never;

function buildUseCase(repository: RepositoryMock) {
  return new UpdateOrderCustomerInfoUseCase(
    repository as unknown as OrderAdminRepository,
  );
}

describe('UpdateOrderCustomerInfoUseCase', () => {
  it('updates only the order customer snapshot fields', async () => {
    const repository = buildRepository();
    const useCase = buildUseCase(repository);

    const result = await useCase.execute(
      'ORD-001',
      {
        edit_reason: 'Customer requested corrections',
        receiver_name: ' Jane Doe ',
        email: ' jane@example.com ',
        receiver_phone: ' 07123456789 ',
        shipping_address: ' 1 Test Street, London ',
        zip_code: ' SW1A 1AA ',
        note: ' Leave at reception ',
      },
      actor,
    );

    expect(repository.updateByCode).toHaveBeenCalledWith(
      'ORD-001',
      expect.objectContaining({
        receiver_name: 'Jane Doe',
        email: 'jane@example.com',
        receiver_phone: '07123456789',
        shipping_address: '1 Test Street, London',
        zip_code: 'SW1A 1AA',
        note: 'Leave at reception',
        metadata: expect.objectContaining({
          invoiceEmail: { status: 'SENT' },
          editHistory: [
            expect.objectContaining({
              type: 'SHIPPING_ADDRESS',
              reason: 'Customer requested corrections',
              actor: { userId: 'admin-id', displayName: 'Admin User' },
            }),
          ],
        }),
      }),
      { transaction: true },
    );
    expect(repository.findByCodeForUpdate).toHaveBeenCalledWith('ORD-001', {
      transaction: true,
    });
    expect(result).toEqual({
      order_code: 'ORD-001',
      receiver_name: 'Jane Doe',
      receiver_phone: '07123456789',
    });
  });

  it('does not clear omitted snapshot fields', async () => {
    const repository = buildRepository();
    const useCase = buildUseCase(repository);

    await useCase.execute('ORD-001', { receiver_phone: '07123456789' }, actor);

    expect(repository.updateByCode).toHaveBeenCalledWith(
      'ORD-001',
      expect.objectContaining({ receiver_phone: '07123456789' }),
      { transaction: true },
    );
  });

  it('requires a resend when customer invoice data changes after issuance', async () => {
    const repository = buildRepository({
      findByCodeForUpdate: jest.fn().mockResolvedValue({
        id: 'order-id',
        order_code: 'ORD-001',
        status: order_status.PROCESSING,
        refund_status: order_refund_summary_status.NONE,
        invoice_number: 'INV000001',
        metadata: {
          invoiceEmail: {
            status: 'SENT',
            trackingId: 'old-tracking-id',
            lastQueuedAt: '2026-08-20T01:00:00.000Z',
            invoiceNumber: 'INV000001',
            lastQueuedBy: {
              userId: 'previous-admin',
              displayName: 'Previous Admin',
            },
            recipient: 'old@example.com',
          },
        },
        receiver_name: 'Old name',
        email: 'old@example.com',
        receiver_phone: '07000000000',
        shipping_address: 'Old address',
        zip_code: 'OLD 1AA',
        note: null,
      }),
    });
    const useCase = buildUseCase(repository);

    await useCase.execute(
      'ORD-001',
      {
        edit_reason: 'Correct invoice recipient',
        receiver_name: 'Jane Doe',
      },
      actor,
    );

    const updateData = repository.updateByCode.mock.calls[0][1];
    expect(updateData.metadata).toEqual(
      expect.objectContaining({
        invoiceEmail: expect.objectContaining({
          status: 'STALE',
          staleReason: 'ORDER_EDITED_AFTER_INVOICE_ISSUED',
        }),
        invoiceCorrection: expect.objectContaining({
          invoiceNumber: 'INV000001',
          reason: 'Correct invoice recipient',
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

  it('does not invalidate an issued invoice for an internal note-only edit', async () => {
    const invoiceEmail = {
      status: 'SENT',
      trackingId: 'current-tracking-id',
      lastQueuedAt: '2026-08-20T01:00:00.000Z',
      invoiceNumber: 'INV000001',
      lastQueuedBy: {
        userId: 'previous-admin',
        displayName: 'Previous Admin',
      },
      recipient: 'old@example.com',
    };
    const repository = buildRepository({
      findByCodeForUpdate: jest.fn().mockResolvedValue({
        id: 'order-id',
        order_code: 'ORD-001',
        status: order_status.PROCESSING,
        refund_status: order_refund_summary_status.NONE,
        invoice_number: 'INV000001',
        metadata: { invoiceEmail },
        receiver_name: 'Old name',
        email: 'old@example.com',
        receiver_phone: '07000000000',
        shipping_address: 'Old address',
        zip_code: 'OLD 1AA',
        note: null,
      }),
    });
    const useCase = buildUseCase(repository);

    await useCase.execute('ORD-001', { note: 'Internal note' }, actor);

    const metadata = repository.updateByCode.mock.calls[0][1].metadata;
    expect(metadata.invoiceEmail).toEqual(invoiceEmail);
    expect(metadata).not.toHaveProperty('invoiceCorrection');
  });

  it('allows phone to be cleared while updating billing address and note', async () => {
    const repository = buildRepository();
    const useCase = buildUseCase(repository);

    await useCase.execute(
      'ORD-001',
      {
        receiver_phone: null,
        shipping_address: '1 Billing Street, London',
        note: 'Customer will collect documents later',
      },
      actor,
    );

    expect(repository.updateByCode).toHaveBeenCalledWith(
      'ORD-001',
      expect.objectContaining({
        receiver_phone: null,
        shipping_address: '1 Billing Street, London',
        note: 'Customer will collect documents later',
      }),
      { transaction: true },
    );
  });

  it('returns not found when the order does not exist', async () => {
    const repository = buildRepository({
      findByCodeForUpdate: jest.fn().mockResolvedValue(null),
    });
    const useCase = buildUseCase(repository);

    await expect(
      useCase.execute('ORD-MISSING', { receiver_name: 'Jane Doe' }, actor),
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(repository.updateByCode).not.toHaveBeenCalled();
  });

  it('allows limited customer snapshot edits for delivered orders', async () => {
    const repository = buildRepository({
      findByCodeForUpdate: jest.fn().mockResolvedValue({
        id: 'order-id',
        status: order_status.DELIVERED,
        refund_status: order_refund_summary_status.NONE,
        metadata: null,
        receiver_phone: null,
      }),
    });
    const useCase = buildUseCase(repository);

    await expect(
      useCase.execute('ORD-001', { receiver_phone: '07123456789' }, actor),
    ).resolves.toBeDefined();
    expect(repository.updateByCode).toHaveBeenCalled();
  });

  it('allows limited customer snapshot edits for fully refunded orders', async () => {
    const repository = buildRepository({
      findByCodeForUpdate: jest.fn().mockResolvedValue({
        id: 'order-id',
        status: order_status.PROCESSING,
        refund_status: order_refund_summary_status.REFUNDED,
        metadata: null,
        receiver_phone: null,
      }),
    });
    const useCase = buildUseCase(repository);

    await expect(
      useCase.execute('ORD-001', { receiver_phone: '07123456789' }, actor),
    ).resolves.toBeDefined();
    expect(repository.updateByCode).toHaveBeenCalled();
  });

  it('rejects cancelled orders', async () => {
    const repository = buildRepository({
      findByCodeForUpdate: jest.fn().mockResolvedValue({
        id: 'order-id',
        status: order_status.CANCELLED,
        refund_status: order_refund_summary_status.NONE,
        metadata: null,
      }),
    });
    const useCase = buildUseCase(repository);

    await expect(
      useCase.execute('ORD-001', { receiver_phone: '07123456789' }, actor),
    ).rejects.toBeInstanceOf(BadRequestError);
    expect(repository.updateByCode).not.toHaveBeenCalled();
  });
});
