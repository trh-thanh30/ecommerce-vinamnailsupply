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
    mergeInvoiceEmailMetadata: jest
      .fn()
      .mockImplementation((_orderId, invoiceEmail) =>
        Promise.resolve({
          ...order,
          metadata: { ...order.metadata, invoiceEmail },
        }),
      ),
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
    expect(orderRepository.mergeInvoiceEmailMetadata).not.toHaveBeenCalled();
  });

  it('queues the dedicated invoice email and merges the latest attempt into order metadata', async () => {
    const { useCase, emailService, orderRepository, orderInvoiceService } =
      buildDependencies();

    const result = await useCase.execute('ORD000123', actor);

    expect(orderInvoiceService.buildDownloadUrl).toHaveBeenCalledWith(
      'order-id',
      'ORD000123',
    );
    expect(emailService.sendJob).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'snapshot@example.com',
        template: 'order-invoice',
        idempotencyKey: expect.stringMatching(/^order-invoice:order-id:/),
        context: expect.objectContaining({
          subject: 'Invoice INV000123 for order ORD000123',
          orderCode: 'ORD000123',
          invoiceNumber: 'INV000123',
          receiverName: 'Customer Name',
          totalAmount: '125.50',
          invoiceDownloadUrl:
            'https://api.example.com/order/ORD000123/invoice.pdf?token=token',
        }),
      }),
    );
    expect(orderRepository.mergeInvoiceEmailMetadata).toHaveBeenCalledWith(
      'order-id',
      {
        lastQueuedAt: expect.any(String),
        invoiceNumber: 'INV000123',
        lastQueuedBy: {
          userId: 'admin-id',
          displayName: 'Invoice Admin',
        },
        recipient: 'snapshot@example.com',
      },
    );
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
    expect(orderRepository.mergeInvoiceEmailMetadata).not.toHaveBeenCalled();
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
      expect(orderRepository.mergeInvoiceEmailMetadata).not.toHaveBeenCalled();
    },
  );

  it('does not record metadata when queueing fails', async () => {
    const { useCase, emailService, orderRepository } = buildDependencies();
    emailService.sendJob.mockRejectedValue(new Error('Queue unavailable'));

    await expect(useCase.execute('ORD000123', actor)).rejects.toThrow(
      'Queue unavailable',
    );
    expect(orderRepository.mergeInvoiceEmailMetadata).not.toHaveBeenCalled();
  });

  it('uses a fresh idempotency key for every resend request', async () => {
    const { useCase, emailService } = buildDependencies();

    await useCase.execute('ORD000123', actor);
    await useCase.execute('ORD000123', actor);

    const firstKey = emailService.sendJob.mock.calls[0][0].idempotencyKey;
    const secondKey = emailService.sendJob.mock.calls[1][0].idempotencyKey;
    expect(firstKey).not.toBe(secondKey);
  });
});
