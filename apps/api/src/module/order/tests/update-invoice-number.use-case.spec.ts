import {
  order_status,
  Prisma,
  user_role,
  user_status,
  type User,
} from '@prisma/client';
import { BadRequestError, ConflictError } from 'app/common/response';
import { OrderRepository } from '../repository/order.repository';
import { UpdateInvoiceNumberUseCase } from '../use-cases/update-invoice-number.use-case';

describe('UpdateInvoiceNumberUseCase', () => {
  const actor: User = {
    id: 'admin-id',
    email: 'admin@example.com',
    username: 'admin',
    password: 'hashed',
    full_name: 'Admin User',
    phone: null,
    avatar_url: null,
    role: user_role.ADMIN,
    status: user_status.ACTIVE,
    is_verified: true,
    refresh_token: null,
    created_at: new Date(),
    updated_at: new Date(),
  };

  const repository = {
    transaction: jest.fn(async (callback: (tx: object) => Promise<void>) =>
      callback({}),
    ),
    findByCode: jest.fn(),
    findByInvoiceNumber: jest.fn(),
    updateInvoiceNumber: jest.fn(),
    createInvoiceNumberChange: jest.fn(),
    findAdminByCode: jest.fn(),
  };
  const invoiceNumberAllocator = {
    lockOrderForInvoiceWithTransaction: jest.fn(),
    syncSequenceWithInvoiceNumberWithTransaction: jest
      .fn()
      .mockResolvedValue(false),
  };
  const useCase = new UpdateInvoiceNumberUseCase(
    repository as unknown as OrderRepository,
    invoiceNumberAllocator as never,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    repository.findByCode.mockResolvedValue({
      id: 'order-id',
      order_code: 'ORD000038',
      invoice_number: 'ORD000038',
      invoice_issued_at: new Date('2026-08-01T00:00:00.000Z'),
    });
    invoiceNumberAllocator.lockOrderForInvoiceWithTransaction.mockResolvedValue(
      {
        id: 'order-id',
        order_code: 'ORD000038',
        invoice_number: 'ORD000038',
        invoice_issued_at: new Date('2026-08-01T00:00:00.000Z'),
        status: order_status.PROCESSING,
      },
    );
    repository.findByInvoiceNumber.mockResolvedValue(null);
    repository.findAdminByCode.mockResolvedValue({
      order_code: 'ORD000038',
      invoice_number: 'INV-2026-00038',
    });
  });

  it('updates the number and records an audit entry in one transaction', async () => {
    const result = await useCase.execute(
      'ORD000038',
      { invoice_number: 'inv-2026-00038', reason: 'Customer correction' },
      actor,
    );

    expect(repository.updateInvoiceNumber).toHaveBeenCalledWith(
      'order-id',
      'INV-2026-00038',
      new Date('2026-08-01T00:00:00.000Z'),
      expect.any(Object),
    );
    expect(
      invoiceNumberAllocator.syncSequenceWithInvoiceNumberWithTransaction,
    ).toHaveBeenCalledWith('INV-2026-00038', expect.any(Object));
    expect(
      invoiceNumberAllocator.lockOrderForInvoiceWithTransaction.mock
        .invocationCallOrder[0],
    ).toBeLessThan(
      invoiceNumberAllocator.syncSequenceWithInvoiceNumberWithTransaction.mock
        .invocationCallOrder[0],
    );
    expect(repository.createInvoiceNumberChange).toHaveBeenCalledWith(
      {
        order_id: 'order-id',
        previous_number: 'ORD000038',
        new_number: 'INV-2026-00038',
        reason: 'Customer correction',
        changed_by_id: 'admin-id',
      },
      expect.any(Object),
    );
    expect(result).toEqual({
      order_code: 'ORD000038',
      invoice_number: 'INV-2026-00038',
    });
  });

  it('uses a default audit reason when the admin only changes the invoice number', async () => {
    await useCase.execute(
      'ORD000038',
      { invoice_number: 'INV-2026-00038' },
      actor,
    );

    expect(repository.createInvoiceNumberChange).toHaveBeenCalledWith(
      expect.objectContaining({
        reason: 'Order/invoice number updated by admin',
      }),
      expect.any(Object),
    );
  });

  it('returns a conflict when a concurrent update wins the unique constraint race', async () => {
    repository.transaction.mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: 'test',
        meta: { target: ['invoice_number'] },
      }),
    );

    await expect(
      useCase.execute('ORD000038', { invoice_number: 'INV-CONCURRENT' }, actor),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('rejects an invoice number already used by another order', async () => {
    repository.findByInvoiceNumber.mockResolvedValue({ id: 'another-order' });

    await expect(
      useCase.execute(
        'ORD000038',
        { invoice_number: 'INV-EXISTING', reason: 'Customer correction' },
        actor,
      ),
    ).rejects.toBeInstanceOf(ConflictError);

    expect(repository.updateInvoiceNumber).not.toHaveBeenCalled();
  });

  it('allows the first invoice number to match the order code', async () => {
    repository.findByCode.mockResolvedValue({
      id: 'order-id',
      order_code: 'ORD000038',
      invoice_number: null,
      invoice_issued_at: null,
    });
    invoiceNumberAllocator.lockOrderForInvoiceWithTransaction.mockResolvedValue(
      {
        id: 'order-id',
        invoice_number: null,
        invoice_issued_at: null,
        status: order_status.PENDING,
      },
    );

    await expect(
      useCase.execute(
        'ORD000038',
        { invoice_number: 'ORD000038', reason: 'First manual issuance' },
        actor,
      ),
    ).resolves.toBeDefined();

    expect(repository.updateInvoiceNumber).toHaveBeenCalledWith(
      'order-id',
      'ORD000038',
      expect.any(Date),
      expect.any(Object),
    );
    expect(repository.createInvoiceNumberChange).toHaveBeenCalledWith(
      expect.objectContaining({ previous_number: null }),
      expect.any(Object),
    );
  });

  it('rejects a no-op change to an existing invoice number', async () => {
    await expect(
      useCase.execute(
        'ORD000038',
        { invoice_number: 'ORD000038', reason: 'No actual change' },
        actor,
      ),
    ).rejects.toBeInstanceOf(BadRequestError);

    expect(repository.findByInvoiceNumber).not.toHaveBeenCalled();
  });

  it('does not manually issue the first invoice number for a cancelled order', async () => {
    invoiceNumberAllocator.lockOrderForInvoiceWithTransaction.mockResolvedValue(
      {
        id: 'order-id',
        invoice_number: null,
        invoice_issued_at: null,
        status: order_status.CANCELLED,
      },
    );

    await expect(
      useCase.execute(
        'ORD000038',
        { invoice_number: 'INV000038', reason: 'Manual issuance' },
        actor,
      ),
    ).rejects.toBeInstanceOf(BadRequestError);

    expect(
      invoiceNumberAllocator.syncSequenceWithInvoiceNumberWithTransaction,
    ).not.toHaveBeenCalled();
    expect(repository.updateInvoiceNumber).not.toHaveBeenCalled();
  });
});
