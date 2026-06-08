import { manual_order_status } from '@prisma/client';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { UpdateManualOrderUseCase } from '../use-cases/update-manual-order.use-case';
import {
  buildActor,
  buildCustomer,
  buildManualOrder,
  buildManualOrderDto,
} from './manual-order-test-helpers';

describe('UpdateManualOrderUseCase', () => {
  it('updates editable fields and replaces items', async () => {
    const current = buildManualOrder({ invoice_number: 'INV000001' });
    const repository = {
      transaction: jest.fn((callback) => callback({})),
      findByCode: jest.fn().mockResolvedValue(current),
      findCustomer: jest.fn().mockResolvedValue(buildCustomer()),
      findAddress: jest.fn().mockResolvedValue({ id: 'address-1' }),
      updateAddress: jest.fn().mockResolvedValue({ id: 'address-1' }),
      createAddress: jest.fn(),
      update: jest
        .fn()
        .mockResolvedValue(buildManualOrder({ invoice_number: 'INV000002' })),
    };
    const assertUniqueInvoice = { execute: jest.fn() };

    const result = await new UpdateManualOrderUseCase(
      repository as any,
      assertUniqueInvoice as any,
    ).execute(
      'MO000001',
      buildManualOrderDto({ invoice_number: 'INV000002' }) as any,
      buildActor(),
    );

    expect(assertUniqueInvoice.execute).toHaveBeenCalledWith(
      'INV000002',
      'manual-order-1',
    );
    expect(repository.update).toHaveBeenCalledWith(
      'manual-order-1',
      expect.objectContaining({
        invoice_number: 'INV000002',
        address_id: 'address-1',
        updated_by_id: 'actor-1',
        items: {
          deleteMany: {},
          create: [expect.objectContaining({ name: 'Product One' })],
        },
      }),
      {},
    );
    expect(result.invoice_number).toBe('INV000002');
  });

  it('throws when manual order is missing', async () => {
    const repository = { findByCode: jest.fn().mockResolvedValue(null) };

    await expect(
      new UpdateManualOrderUseCase(
        repository as any,
        { execute: jest.fn() } as any,
      ).execute('MO404', buildManualOrderDto() as any, buildActor()),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('rejects editing a void manual order', async () => {
    const repository = {
      findByCode: jest
        .fn()
        .mockResolvedValue(
          buildManualOrder({ status: manual_order_status.VOID }),
        ),
      update: jest.fn(),
    };

    await expect(
      new UpdateManualOrderUseCase(
        repository as any,
        { execute: jest.fn() } as any,
      ).execute('MO000001', buildManualOrderDto() as any, buildActor()),
    ).rejects.toBeInstanceOf(BadRequestError);
    expect(repository.update).not.toHaveBeenCalled();
  });
});
