import { OrderAdminRepository } from '../repositories/order-admin.repository';

describe('OrderAdminRepository invoice email claim', () => {
  it('compares the expected correction revision in the atomic claim', async () => {
    const queryRaw = jest.fn().mockResolvedValue([]);
    const repository = new OrderAdminRepository({
      $queryRaw: queryRaw,
    } as never);

    await repository.claimInvoiceEmailAttempt(
      '8ec8b92e-6d47-4fe6-b446-abfb9909cdad',
      'INV000142',
      {
        status: 'QUEUED',
        trackingId: 'tracking-id',
        revisionId: 'revision-2',
      },
      'revision-2',
    );

    const query = queryRaw.mock.calls[0][0];
    expect(query.strings.join(' ')).toContain(
      `"metadata"->'invoiceCorrection'->>'revisionId'`,
    );
    expect(query.values).toEqual(expect.arrayContaining(['revision-2']));
  });
});
