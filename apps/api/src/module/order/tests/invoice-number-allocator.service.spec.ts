import { order_status } from '@prisma/client';
import { NotFoundError } from 'app/common/response';
import { InvoiceNumberAllocatorService } from '../services/invoice-number-allocator.service';

function buildTransaction(
  order: {
    id: string;
    order_code?: string;
    invoice_number: string | null;
    invoice_issued_at: Date | null;
    status: order_status;
  } | null,
) {
  return {
    $queryRaw: jest.fn().mockResolvedValue(
      order
        ? [
            {
              order_code: 'INV000001',
              ...order,
            },
          ]
        : [],
    ),
    invoiceSequence: {
      update: jest.fn().mockResolvedValue({
        current_value: 42n,
        padding: 6,
      }),
      findUnique: jest.fn().mockResolvedValue({ key: 'INV' }),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    order: {
      update: jest.fn().mockResolvedValue({ id: order?.id }),
    },
  } as any;
}

describe('InvoiceNumberAllocatorService', () => {
  it('issues the next padded invoice number and timestamp atomically', async () => {
    const tx = buildTransaction({
      id: '8ec8b92e-6d47-4fe6-b446-abfb9909cdad',
      invoice_number: null,
      invoice_issued_at: null,
      status: order_status.PROCESSING,
    });
    const service = new InvoiceNumberAllocatorService({} as any);

    const result = await service.issueForOrderWithTransaction(
      '8ec8b92e-6d47-4fe6-b446-abfb9909cdad',
      tx,
    );

    expect(result).toEqual({
      invoiceNumber: 'INV000042',
      issuedAt: expect.any(Date),
      newlyIssued: true,
    });
    expect(tx.invoiceSequence.update).toHaveBeenCalledWith({
      where: { key: 'INV' },
      data: { current_value: { increment: 1 } },
      select: { current_value: true, padding: true },
    });
    expect(tx.order.update).toHaveBeenCalledWith({
      where: { id: '8ec8b92e-6d47-4fe6-b446-abfb9909cdad' },
      data: {
        invoice_number: 'INV000042',
        invoice_issued_at: result.issuedAt,
      },
    });
  });

  it('issues an ORD invoice for an ORD order using its independent sequence', async () => {
    const tx = buildTransaction({
      id: '8ec8b92e-6d47-4fe6-b446-abfb9909cdad',
      order_code: 'ORD000021',
      invoice_number: null,
      invoice_issued_at: null,
      status: order_status.PROCESSING,
    });
    tx.invoiceSequence.update.mockResolvedValueOnce({
      current_value: 21n,
      padding: 6,
    });
    const service = new InvoiceNumberAllocatorService({} as any);

    await expect(
      service.issueForOrderWithTransaction(
        '8ec8b92e-6d47-4fe6-b446-abfb9909cdad',
        tx,
      ),
    ).resolves.toEqual(
      expect.objectContaining({
        invoiceNumber: 'ORD000021',
        newlyIssued: true,
      }),
    );
    expect(tx.invoiceSequence.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { key: 'ORD' } }),
    );
  });

  it('automatically issues a VNT invoice for a VNT admin order', async () => {
    const tx = buildTransaction({
      id: '8ec8b92e-6d47-4fe6-b446-abfb9909cdad',
      order_code: 'VNT000025',
      invoice_number: null,
      invoice_issued_at: null,
      status: order_status.PROCESSING,
    });
    tx.invoiceSequence.update.mockResolvedValueOnce({
      current_value: 25n,
      padding: 6,
    });
    const service = new InvoiceNumberAllocatorService({} as any);

    await expect(
      service.issueForOrderWithTransaction(
        '8ec8b92e-6d47-4fe6-b446-abfb9909cdad',
        tx,
      ),
    ).resolves.toEqual(
      expect.objectContaining({
        invoiceNumber: 'VNT000025',
        newlyIssued: true,
      }),
    );
    expect(tx.invoiceSequence.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { key: 'VNT' } }),
    );
  });

  it('returns an existing invoice without consuming another sequence value', async () => {
    const issuedAt = new Date('2026-08-18T08:00:00.000Z');
    const tx = buildTransaction({
      id: '8ec8b92e-6d47-4fe6-b446-abfb9909cdad',
      invoice_number: 'INV000041',
      invoice_issued_at: issuedAt,
      status: order_status.PROCESSING,
    });
    const service = new InvoiceNumberAllocatorService({} as any);

    await expect(
      service.issueForOrderWithTransaction(
        '8ec8b92e-6d47-4fe6-b446-abfb9909cdad',
        tx,
      ),
    ).resolves.toEqual({
      invoiceNumber: 'INV000041',
      issuedAt,
      newlyIssued: false,
    });
    expect(tx.invoiceSequence.update).not.toHaveBeenCalled();
    expect(tx.order.update).not.toHaveBeenCalled();
  });

  it('fails without consuming a sequence value when the order does not exist', async () => {
    const tx = buildTransaction(null);
    const service = new InvoiceNumberAllocatorService({} as any);

    await expect(
      service.issueForOrderWithTransaction(
        '8ec8b92e-6d47-4fe6-b446-abfb9909cdad',
        tx,
      ),
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(tx.invoiceSequence.update).not.toHaveBeenCalled();
  });

  it('opens a transaction when no transaction client is supplied', async () => {
    const tx = buildTransaction({
      id: '8ec8b92e-6d47-4fe6-b446-abfb9909cdad',
      invoice_number: null,
      invoice_issued_at: null,
      status: order_status.PROCESSING,
    });
    const prisma = {
      $transaction: jest.fn((callback) => callback(tx)),
    } as any;
    const service = new InvoiceNumberAllocatorService(prisma);

    await expect(
      service.issueForOrder('8ec8b92e-6d47-4fe6-b446-abfb9909cdad'),
    ).resolves.toEqual(
      expect.objectContaining({
        invoiceNumber: 'INV000042',
        newlyIssued: true,
      }),
    );
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
  });

  it('advances the counter when a manual number belongs to the default series', async () => {
    const tx = buildTransaction(null);
    const service = new InvoiceNumberAllocatorService({} as any);

    await expect(
      service.syncSequenceWithInvoiceNumberWithTransaction('INV000120', tx),
    ).resolves.toBe(true);
    expect(tx.invoiceSequence.updateMany).toHaveBeenCalledWith({
      where: { key: 'INV', current_value: { lt: 120n } },
      data: { current_value: 120n },
    });
  });

  it('does not move the counter for an independent manual series', async () => {
    const tx = buildTransaction(null);
    const service = new InvoiceNumberAllocatorService({} as any);

    await expect(
      service.syncSequenceWithInvoiceNumberWithTransaction(
        'INV-2026-00120',
        tx,
      ),
    ).resolves.toBe(false);
    expect(tx.invoiceSequence.updateMany).not.toHaveBeenCalled();
  });

  it('syncs a canonical manual invoice using its own prefix, not the order prefix', async () => {
    const tx = buildTransaction(null);
    const service = new InvoiceNumberAllocatorService({} as any);

    await expect(
      service.syncSequenceWithInvoiceNumberWithTransaction('VNT000120', tx),
    ).resolves.toBe(true);
    expect(tx.invoiceSequence.findUnique).toHaveBeenCalledWith({
      where: { key: 'VNT' },
      select: { key: true },
    });
    expect(tx.invoiceSequence.updateMany).toHaveBeenCalledWith({
      where: { key: 'VNT', current_value: { lt: 120n } },
      data: { current_value: 120n },
    });
  });

  it('does not create a sequence for an arbitrary manual invoice prefix', async () => {
    const tx = buildTransaction(null);
    const service = new InvoiceNumberAllocatorService({} as any);

    await expect(
      service.syncSequenceWithInvoiceNumberWithTransaction('ABC000120', tx),
    ).resolves.toBe(false);
    expect(tx.invoiceSequence.findUnique).not.toHaveBeenCalled();
    expect(tx.invoiceSequence.updateMany).not.toHaveBeenCalled();
  });

  it('does not issue a payment invoice for a cancelled order', async () => {
    const tx = buildTransaction({
      id: '8ec8b92e-6d47-4fe6-b446-abfb9909cdad',
      invoice_number: null,
      invoice_issued_at: null,
      status: order_status.CANCELLED,
    });
    const service = new InvoiceNumberAllocatorService({} as any);

    await expect(
      service.issueForOrderWithTransaction(
        '8ec8b92e-6d47-4fe6-b446-abfb9909cdad',
        tx,
      ),
    ).resolves.toEqual({
      invoiceNumber: null,
      issuedAt: null,
      newlyIssued: false,
      skippedReason: 'ORDER_CANCELLED',
    });
    expect(tx.invoiceSequence.update).not.toHaveBeenCalled();
    expect(tx.order.update).not.toHaveBeenCalled();
  });

  it('still issues an invoice for a refund on a cancelled order', async () => {
    const tx = buildTransaction({
      id: '8ec8b92e-6d47-4fe6-b446-abfb9909cdad',
      invoice_number: null,
      invoice_issued_at: null,
      status: order_status.CANCELLED,
    });
    const service = new InvoiceNumberAllocatorService({} as any);

    await expect(
      service.issueForRefundWithTransaction(
        '8ec8b92e-6d47-4fe6-b446-abfb9909cdad',
        tx,
      ),
    ).resolves.toEqual(
      expect.objectContaining({
        invoiceNumber: 'INV000042',
        newlyIssued: true,
      }),
    );
  });
});
