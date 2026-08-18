import { OrderNotificationService } from '../order-notification.service';

describe('OrderNotificationService invoice lifecycle', () => {
  it('keeps order acknowledgement on the order code and exposes the issued invoice separately', async () => {
    const order = {
      id: 'order-id',
      order_code: 'ORD000001',
      invoice_number: 'INV-2026-0001',
      email: 'customer@example.com',
      customer_id: 'customer-id',
      customer: { id: 'customer-id', user_id: 'user-id', email: null },
      address: null,
      items: [],
      payments: [],
      status: 'PENDING',
      subtotal: 100,
      discount_amount: 0,
      shipping_fee: 0,
      vat_amount: 0,
      vat_enabled: false,
      vat_label: 'VAT',
      total_amount: 100,
      fulfillment_method: 'SHIPPING',
      receiver_name: 'Customer',
      receiver_phone: '0123456789',
      shipping_address: 'Address',
      zip_code: 'AB12CD',
      note: null,
      created_at: new Date('2026-08-18T00:00:00.000Z'),
    } as any;
    const repository = {
      findForNotification: jest.fn().mockResolvedValue(order),
      findActiveAdminEmails: jest.fn().mockResolvedValue([]),
    } as any;
    const emailService = {
      sendJob: jest.fn().mockResolvedValue(undefined),
    } as any;
    const notificationService = {
      createSystem: jest.fn().mockResolvedValue(undefined),
    } as any;
    const invoiceService = {
      buildDownloadUrl: jest
        .fn()
        .mockReturnValue('https://example.com/invoice.pdf'),
    } as any;
    const service = new OrderNotificationService(
      repository,
      emailService,
      notificationService,
      invoiceService,
    );

    await service.sendOrderConfirmation(order.id);

    expect(emailService.sendJob).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'customer@example.com',
        context: expect.objectContaining({
          orderCode: 'ORD000001',
          invoiceNumber: 'INV-2026-0001',
          invoiceIssued: true,
          invoiceDownloadUrl: 'https://example.com/invoice.pdf',
          subject: 'Order ORD000001 confirmation',
        }),
      }),
    );
    expect(notificationService.createSystem).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Order ORD000001 created',
        metadata: expect.objectContaining({ order_code: 'ORD000001' }),
      }),
    );
  });

  it('does not add an invoice link before the invoice is issued', async () => {
    const order = {
      id: 'order-id',
      order_code: 'ORD000002',
      invoice_number: null,
      email: 'customer@example.com',
      customer_id: 'customer-id',
      customer: { id: 'customer-id', user_id: null, email: null },
      address: null,
      items: [],
      payments: [],
      status: 'PENDING',
      subtotal: 100,
      discount_amount: 0,
      shipping_fee: 0,
      vat_amount: 0,
      vat_enabled: false,
      vat_label: 'VAT',
      total_amount: 100,
      fulfillment_method: 'SHIPPING',
      receiver_name: 'Customer',
      receiver_phone: '0123456789',
      shipping_address: 'Address',
      zip_code: 'AB12CD',
      note: null,
      created_at: new Date('2026-08-18T00:00:00.000Z'),
    } as any;
    const emailService = { sendJob: jest.fn().mockResolvedValue(undefined) };
    const invoiceService = { buildDownloadUrl: jest.fn() };
    const service = new OrderNotificationService(
      {
        findForNotification: jest.fn().mockResolvedValue(order),
        findActiveAdminEmails: jest.fn().mockResolvedValue([]),
      } as any,
      emailService as any,
      { createSystem: jest.fn().mockResolvedValue(undefined) } as any,
      invoiceService as any,
    );

    await service.sendOrderConfirmation(order.id);

    expect(emailService.sendJob).toHaveBeenCalledWith(
      expect.objectContaining({
        context: expect.objectContaining({
          orderCode: 'ORD000002',
          invoiceNumber: null,
          invoiceIssued: false,
          invoiceDownloadUrl: null,
        }),
      }),
    );
    expect(invoiceService.buildDownloadUrl).not.toHaveBeenCalled();
  });
});
