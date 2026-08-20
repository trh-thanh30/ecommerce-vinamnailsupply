import { GetCustomerOrderUseCase } from '../use-cases/get-customer-order.use-case';

describe('GetCustomerOrderUseCase', () => {
  it('returns a derived download flag without exposing invoice audit metadata', async () => {
    const repository = {
      findForCustomer: jest.fn().mockResolvedValue({
        id: 'order-id',
        order_code: 'ORD000001',
        invoice_number: 'INV000001',
        metadata: {
          invoiceEmail: {
            status: 'SENT',
            invoiceNumber: 'INV000001',
            trackingId: 'internal-tracking-id',
            lastQueuedBy: {
              userId: 'admin-id',
              displayName: 'Admin',
            },
          },
        },
      }),
    };
    const useCase = new GetCustomerOrderUseCase(repository as never);

    const order = await useCase.execute('order-id', 'customer-id');

    expect(order).toEqual(
      expect.objectContaining({
        invoice_status: 'ISSUED',
        can_download_invoice: true,
      }),
    );
    expect(order).not.toHaveProperty('metadata');
  });

  it('does not allow downloading when the sent audit belongs to an old invoice number', async () => {
    const repository = {
      findForCustomerByCode: jest.fn().mockResolvedValue({
        id: 'order-id',
        order_code: 'ORD000001',
        invoice_number: 'INV000002',
        metadata: {
          invoiceEmail: {
            status: 'SENT',
            invoiceNumber: 'INV000001',
          },
        },
      }),
    };
    const useCase = new GetCustomerOrderUseCase(repository as never);

    const order = await useCase.executeByCode('ORD000001', 'customer-id');

    expect(order?.can_download_invoice).toBe(false);
    expect(order).not.toHaveProperty('metadata');
  });
});
