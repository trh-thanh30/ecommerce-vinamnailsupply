import { order_refund_summary_status, order_status } from '@prisma/client';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { OrderAdminRepository } from '../repository/order-admin.repository';
import { UpdateOrderCustomerInfoUseCase } from '../use-cases/update-order-customer-info.use-case';

type RepositoryMock = {
  findByCode: jest.Mock;
  updateByCode: jest.Mock;
  findDetailsByCode: jest.Mock;
};

function buildRepository(overrides: Record<string, unknown> = {}) {
  return {
    findByCode: jest.fn().mockResolvedValue({
      id: 'order-id',
      order_code: 'ORD-001',
      status: order_status.PROCESSING,
      refund_status: order_refund_summary_status.NONE,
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

function buildUseCase(repository: RepositoryMock) {
  return new UpdateOrderCustomerInfoUseCase(
    repository as unknown as OrderAdminRepository,
  );
}

describe('UpdateOrderCustomerInfoUseCase', () => {
  it('updates only the order customer snapshot fields', async () => {
    const repository = buildRepository();
    const useCase = buildUseCase(repository);

    const result = await useCase.execute('ORD-001', {
      receiver_name: ' Jane Doe ',
      email: ' jane@example.com ',
      receiver_phone: ' 07123456789 ',
      shipping_address: ' 1 Test Street, London ',
      zip_code: ' SW1A 1AA ',
      note: ' Leave at reception ',
    });

    expect(repository.updateByCode).toHaveBeenCalledWith('ORD-001', {
      receiver_name: 'Jane Doe',
      email: 'jane@example.com',
      receiver_phone: '07123456789',
      shipping_address: '1 Test Street, London',
      zip_code: 'SW1A 1AA',
      note: 'Leave at reception',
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

    await useCase.execute('ORD-001', {
      receiver_phone: '07123456789',
    });

    expect(repository.updateByCode).toHaveBeenCalledWith('ORD-001', {
      receiver_phone: '07123456789',
    });
  });

  it('allows phone to be cleared while updating billing address and note', async () => {
    const repository = buildRepository();
    const useCase = buildUseCase(repository);

    await useCase.execute('ORD-001', {
      receiver_phone: null,
      shipping_address: '1 Billing Street, London',
      note: 'Customer will collect documents later',
    });

    expect(repository.updateByCode).toHaveBeenCalledWith('ORD-001', {
      receiver_phone: null,
      shipping_address: '1 Billing Street, London',
      note: 'Customer will collect documents later',
    });
  });

  it('returns not found when the order does not exist', async () => {
    const repository = buildRepository({
      findByCode: jest.fn().mockResolvedValue(null),
    });
    const useCase = buildUseCase(repository);

    await expect(
      useCase.execute('ORD-MISSING', { receiver_name: 'Jane Doe' }),
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(repository.updateByCode).not.toHaveBeenCalled();
  });

  it('rejects delivered orders', async () => {
    const repository = buildRepository({
      findByCode: jest.fn().mockResolvedValue({
        id: 'order-id',
        status: order_status.DELIVERED,
        refund_status: order_refund_summary_status.NONE,
      }),
    });
    const useCase = buildUseCase(repository);

    await expect(
      useCase.execute('ORD-001', { receiver_phone: '07123456789' }),
    ).rejects.toBeInstanceOf(BadRequestError);
    expect(repository.updateByCode).not.toHaveBeenCalled();
  });

  it('rejects fully refunded orders', async () => {
    const repository = buildRepository({
      findByCode: jest.fn().mockResolvedValue({
        id: 'order-id',
        status: order_status.PROCESSING,
        refund_status: order_refund_summary_status.REFUNDED,
      }),
    });
    const useCase = buildUseCase(repository);

    await expect(
      useCase.execute('ORD-001', { receiver_phone: '07123456789' }),
    ).rejects.toBeInstanceOf(BadRequestError);
    expect(repository.updateByCode).not.toHaveBeenCalled();
  });
});
