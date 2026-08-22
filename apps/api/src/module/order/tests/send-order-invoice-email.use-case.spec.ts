import { SendOrderInvoiceEmailUseCase } from '../use-cases/send-order-invoice-email.use-case';

const actor = {
  id: 'admin-id',
  full_name: 'Invoice Admin',
  username: 'invoice-admin',
} as any;

function buildOrder(overrides: Record<string, unknown> = {}) {
  return {
    id: 'order-id',
    order_code: 'ORD000123',
    invoice_number: 'INV000123',
    created_at: new Date('2026-08-10T23:30:00.000Z'),
    invoice_issued_at: new Date('2026-08-20T00:00:00.000Z'),
    metadata: { source: 'checkout' },
    email: 'snapshot@example.com',
    receiver_name: 'Customer Name',
    total_amount: 125.5,
    customer: { email: 'customer@example.com' },
    address: { email: 'address@example.com' },
    ...overrides,
  } as any;
}

function buildDependencies(order = buildOrder()) {
  const orderRepository = {
    findForInvoiceEmail: jest.fn().mockResolvedValue(order),
    claimInvoiceEmailAttempt: jest
      .fn()
      .mockImplementation((_orderId, _invoiceNumber, invoiceEmail) =>
        Promise.resolve({
          ...order,
          metadata: { ...order.metadata, invoiceEmail },
        }),
      ),
    updateInvoiceEmailDeliveryMetadata: jest.fn().mockResolvedValue(1),
  } as any;
  const emailService = {
    sendJob: jest.fn().mockResolvedValue(undefined),
  } as any;
  const orderInvoiceService = {
    buildDownloadUrl: jest
      .fn()
      .mockReturnValue(
        'https://api.example.com/order/ORD000123/invoice.pdf?token=token',
      ),
  } as any;

  return {
    orderRepository,
    emailService,
    orderInvoiceService,
    useCase: new SendOrderInvoiceEmailUseCase(
      orderRepository,
      emailService,
      orderInvoiceService,
    ),
  };
}

describe('SendOrderInvoiceEmailUseCase', () => {
  it('rejects an unknown order', async () => {
    const { useCase, emailService, orderRepository } = buildDependencies(null);

    await expect(useCase.execute('ORD-MISSING', actor)).rejects.toThrow(
      'Order not found',
    );
    expect(emailService.sendJob).not.toHaveBeenCalled();
    expect(orderRepository.claimInvoiceEmailAttempt).not.toHaveBeenCalled();
  });

  it('records a queued delivery before publishing the tracked invoice email job', async () => {
    const { useCase, emailService, orderRepository, orderInvoiceService } =
      buildDependencies();

    const result = await useCase.execute('ORD000123', actor);

    expect(orderInvoiceService.buildDownloadUrl).toHaveBeenCalledWith(
      'order-id',
      'ORD000123',
      null,
    );
    expect(emailService.sendJob).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'snapshot@example.com',
        template: 'order-invoice',
        idempotencyKey: expect.stringMatching(/^order-invoice:order-id:/),
        deliveryTracking: {
          type: 'order-invoice',
          orderId: 'order-id',
          invoiceNumber: 'INV000123',
          trackingId: expect.any(String),
          revisionId: null,
        },
        context: expect.objectContaining({
          subject: 'Invoice INV000123 for order ORD000123',
          orderCode: 'ORD000123',
          invoiceNumber: 'INV000123',
          invoiceDate: '11 Aug 2026',
          receiverName: 'Customer Name',
          totalAmount: '125.50',
          invoiceDownloadUrl:
            'https://api.example.com/order/ORD000123/invoice.pdf?token=token',
        }),
      }),
    );
    expect(orderRepository.claimInvoiceEmailAttempt).toHaveBeenCalledWith(
      'order-id',
      'INV000123',
      {
        status: 'QUEUED',
        trackingId: expect.any(String),
        lastQueuedAt: expect.any(String),
        invoiceNumber: 'INV000123',
        lastQueuedBy: {
          userId: 'admin-id',
          displayName: 'Invoice Admin',
        },
        recipient: 'snapshot@example.com',
      },
      null,
    );
    expect(
      orderRepository.claimInvoiceEmailAttempt.mock.invocationCallOrder[0],
    ).toBeLessThan(emailService.sendJob.mock.invocationCallOrder[0]);
    expect(result).toEqual(
      expect.objectContaining({
        order_code: 'ORD000123',
        invoice_number: 'INV000123',
        metadata: expect.objectContaining({
          source: 'checkout',
          invoiceEmail: expect.objectContaining({
            recipient: 'snapshot@example.com',
          }),
        }),
      }),
    );
  });

  it('falls back to the customer email and then the address email', async () => {
    const customerFallback = buildDependencies(
      buildOrder({ email: ' ', customer: { email: 'customer@example.com' } }),
    );
    await customerFallback.useCase.execute('ORD000123', actor);
    expect(customerFallback.emailService.sendJob).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'customer@example.com' }),
    );

    const addressFallback = buildDependencies(
      buildOrder({
        email: null,
        customer: { email: '' },
        address: { email: 'address@example.com' },
      }),
    );
    await addressFallback.useCase.execute('ORD000123', actor);
    expect(addressFallback.emailService.sendJob).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'address@example.com' }),
    );
  });

  it('rejects an order whose invoice has not been issued', async () => {
    const { useCase, emailService, orderRepository } = buildDependencies(
      buildOrder({ invoice_number: null, invoice_issued_at: null }),
    );

    await expect(useCase.execute('ORD000123', actor)).rejects.toThrow(
      'Invoice has not been issued for this order',
    );
    expect(emailService.sendJob).not.toHaveBeenCalled();
    expect(orderRepository.claimInvoiceEmailAttempt).not.toHaveBeenCalled();
  });

  it.each([null, '', 'not-an-email'])(
    'rejects missing or invalid recipient email: %s',
    async (email) => {
      const { useCase, emailService, orderRepository } = buildDependencies(
        buildOrder({
          email,
          customer: { email: null },
          address: { email: null },
        }),
      );

      await expect(useCase.execute('ORD000123', actor)).rejects.toThrow(
        'Customer email is missing or invalid',
      );
      expect(emailService.sendJob).not.toHaveBeenCalled();
      expect(orderRepository.claimInvoiceEmailAttempt).not.toHaveBeenCalled();
    },
  );

  it('records a failed delivery attempt when queueing fails', async () => {
    const { useCase, emailService, orderRepository } = buildDependencies();
    emailService.sendJob.mockRejectedValue(new Error('Queue unavailable'));

    await expect(useCase.execute('ORD000123', actor)).rejects.toThrow(
      'Queue unavailable',
    );
    const trackingId =
      orderRepository.claimInvoiceEmailAttempt.mock.calls[0][2].trackingId;
    expect(
      orderRepository.updateInvoiceEmailDeliveryMetadata,
    ).toHaveBeenCalledWith('order-id', trackingId, 'INV000123', {
      status: 'FAILED',
      lastFailedAt: expect.any(String),
    });
  });

  it('uses a fresh idempotency key for every resend request', async () => {
    const { useCase, emailService } = buildDependencies();

    await useCase.execute('ORD000123', actor);
    await useCase.execute('ORD000123', actor);

    const firstKey = emailService.sendJob.mock.calls[0][0].idempotencyKey;
    const secondKey = emailService.sendJob.mock.calls[1][0].idempotencyKey;
    expect(firstKey).not.toBe(secondKey);
  });

  it('queues the current correction revision when resending an edited invoice', async () => {
    const { useCase, orderRepository } = buildDependencies(
      buildOrder({
        metadata: {
          source: 'checkout',
          invoiceCorrection: { revisionId: 'revision-2' },
        },
      }),
    );

    await useCase.execute('ORD000123', actor);

    expect(orderRepository.claimInvoiceEmailAttempt).toHaveBeenCalledWith(
      'order-id',
      'INV000123',
      expect.objectContaining({ revisionId: 'revision-2' }),
      'revision-2',
    );
  });

  it('does not enqueue a duplicate while the current invoice attempt is active', async () => {
    const { useCase, emailService, orderRepository } = buildDependencies();
    orderRepository.claimInvoiceEmailAttempt.mockResolvedValueOnce(undefined);

    await expect(useCase.execute('ORD000123', actor)).rejects.toThrow(
      'The order changed or an invoice email is already queued',
    );
    expect(emailService.sendJob).not.toHaveBeenCalled();
  });
});
