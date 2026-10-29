import { InvoiceEmailDeliveryTrackerService } from '../services/invoice-email-delivery-tracker.service';

describe('InvoiceEmailDeliveryTrackerService', () => {
  const tracking = {
    type: 'order-invoice' as const,
    orderId: '8ec8b92e-6d47-4fe6-b446-abfb9909cdad',
    invoiceNumber: 'INV000142',
    trackingId: 'tracking-id',
    revisionId: 'revision-2',
  };

  it('updates only the matching invoice delivery attempt', async () => {
    const executeRaw = jest.fn().mockResolvedValue(1);
    const service = new InvoiceEmailDeliveryTrackerService({
      $executeRaw: executeRaw,
    } as any);

    await service.markSent(tracking);

    expect(executeRaw).toHaveBeenCalledTimes(1);
    const query = executeRaw.mock.calls[0][0];
    expect(query.values).toEqual(
      expect.arrayContaining([
        tracking.orderId,
        tracking.trackingId,
        tracking.invoiceNumber,
        tracking.revisionId,
      ]),
    );
    expect(query.values).toEqual(
      expect.arrayContaining([expect.stringContaining('"status":"SENT"')]),
    );
  });

  it('surfaces audit persistence failures so the worker can retry tracking', async () => {
    const service = new InvoiceEmailDeliveryTrackerService({
      $executeRaw: jest
        .fn()
        .mockRejectedValue(new Error('Database unavailable')),
    } as any);

    await expect(service.markSent(tracking)).rejects.toThrow(
      'Database unavailable',
    );
  });
});
