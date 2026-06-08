import { NotFoundError } from 'app/common/response';
import { CreateManualOrderUseCase } from '../use-cases/create-manual-order.use-case';
import {
  buildActor,
  buildCustomer,
  buildManualOrder,
  buildManualOrderDto,
} from './manual-order-test-helpers';

describe('CreateManualOrderUseCase', () => {
  it('creates a manual order with generated code and serialized totals', async () => {
    const repository = {
      transaction: jest.fn((callback) => callback({})),
      findCustomer: jest.fn().mockResolvedValue(buildCustomer()),
      findAddress: jest.fn().mockResolvedValue({ id: 'address-1' }),
      updateAddress: jest.fn().mockResolvedValue({ id: 'address-1' }),
      createAddress: jest.fn(),
      create: jest.fn().mockResolvedValue(buildManualOrder()),
    };
    const generateCode = {
      execute: jest
        .fn()
        .mockResolvedValueOnce('INV000001')
        .mockResolvedValueOnce('MO000001'),
    };
    const assertUniqueInvoice = { execute: jest.fn() };

    const result = await new CreateManualOrderUseCase(
      repository as any,
      generateCode as any,
      assertUniqueInvoice as any,
    ).execute(
      buildManualOrderDto({ invoice_number: undefined }) as any,
      buildActor(),
    );

    expect(generateCode.execute).toHaveBeenCalledWith('invoice_number', 'INV');
    expect(generateCode.execute).toHaveBeenCalledWith(
      'manual_order_code',
      'MO',
    );
    expect(assertUniqueInvoice.execute).toHaveBeenCalledWith('INV000001');
    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        manual_order_code: 'MO000001',
        invoice_number: 'INV000001',
        customer_id: 'customer-1',
        address_id: 'address-1',
        created_by_id: 'actor-1',
        items: {
          create: [expect.objectContaining({ name: 'Product One' })],
        },
      }),
      {},
    );
    expect(result.total_amount).toBe(12);
  });

  it('uses a provided trimmed invoice number', async () => {
    const repository = {
      transaction: jest.fn((callback) => callback({})),
      findCustomer: jest.fn().mockResolvedValue(buildCustomer()),
      findAddress: jest.fn().mockResolvedValue({ id: 'address-1' }),
      updateAddress: jest.fn().mockResolvedValue({ id: 'address-1' }),
      createAddress: jest.fn(),
      create: jest.fn().mockResolvedValue(buildManualOrder()),
    };
    const generateCode = {
      execute: jest.fn().mockResolvedValue('MO000001'),
    };
    const assertUniqueInvoice = { execute: jest.fn() };

    await new CreateManualOrderUseCase(
      repository as any,
      generateCode as any,
      assertUniqueInvoice as any,
    ).execute(
      buildManualOrderDto({ invoice_number: ' INV-MANUAL ' }) as any,
      buildActor(),
    );

    expect(assertUniqueInvoice.execute).toHaveBeenCalledWith('INV-MANUAL');
    expect(generateCode.execute).toHaveBeenCalledTimes(1);
  });

  it('throws when customer is missing', async () => {
    const repository = {
      findCustomer: jest.fn().mockResolvedValue(null),
      create: jest.fn(),
    };

    await expect(
      new CreateManualOrderUseCase(
        repository as any,
        { execute: jest.fn() } as any,
        { execute: jest.fn() } as any,
      ).execute(buildManualOrderDto() as any, buildActor()),
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(repository.create).not.toHaveBeenCalled();
  });
});
