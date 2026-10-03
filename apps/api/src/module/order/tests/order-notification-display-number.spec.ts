import { OrderNotificationService } from '../services/order-notification.service';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

describe('OrderNotificationService invoice lifecycle', () => {
  it('does not render an invoice download action in the confirmation template', () => {
    const template = readFileSync(
      join(
        process.cwd(),
        'src/module/email/templates/order-confirmation.mjml.hbs',
      ),
      'utf8',
    );

    expect(template).not.toContain('invoiceDownloadUrl');
    expect(template).not.toContain('Download invoice PDF');
  });

  it('does not render an invoice download action in the payment-link template', () => {
    const template = readFileSync(
      join(
        process.cwd(),
        'src/module/email/templates/order-payment-link.mjml.hbs',
      ),
      'utf8',
    );

    expect(template).not.toContain('invoiceDownloadUrl');
    expect(template).not.toContain('Download invoice PDF');
  });

  it('queues a payment-received email once for its Checkout Session', async () => {
    const order = {
      id: 'order-id',
      order_code: 'ORD000003',
      invoice_number: 'INV000003',
      email: 'customer@example.com',
      customer_id: null,
      customer: null,
      address: null,
      items: [],
      payments: [
        {
          payment_method: 'STRIPE',
          status: 'PAID',
          amount: 100,
          payment_link_url: null,
        },
      ],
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
      created_at: new Date('2026-10-03T00:00:00.000Z'),
    } as any;
    const emailService = { sendJob: jest.fn().mockResolvedValue(undefined) };
    const service = new OrderNotificationService(
      { findForNotification: jest.fn().mockResolvedValue(order) } as any,
      emailService as any,
      { resolve: jest.fn().mockResolvedValue([]) } as any,
      { createSystem: jest.fn().mockResolvedValue(undefined) } as any,
    );

    await service.sendAdminOrderPaymentReceived(order.id, 'cs_paid');

    expect(emailService.sendJob).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'customer@example.com',
        template: 'order-payment-received',
        idempotencyKey: 'order-payment-received:order-id:cs_paid',
        context: expect.objectContaining({
          orderCode: 'ORD000003',
          orderStatus: 'PENDING',
          paymentStatus: 'PAID',
          subject: 'Payment received for order ORD000003',
        }),
      }),
    );
  });

  it('keeps an issued invoice out of the automatic order confirmation', async () => {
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
      {
        resolve: jest
          .fn()
          .mockResolvedValue([{ id: 'admin-1', email: 'owner@example.com' }]),
      } as any,
      notificationService,
    );

    await service.sendOrderConfirmation(order.id);

    expect(emailService.sendJob).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'customer@example.com',
        context: expect.objectContaining({
          orderCode: 'ORD000001',
          invoiceNumber: 'INV-2026-0001',
          invoiceIssued: true,
          hasCustomerAccount: true,
          subject: 'Order ORD000001 confirmation',
        }),
      }),
    );
    const customerEmailJob = emailService.sendJob.mock.calls.find(
      ([job]) => job.to === 'customer@example.com',
    )?.[0];
    expect(customerEmailJob.context).not.toHaveProperty('invoiceDownloadUrl');
    expect(invoiceService.buildDownloadUrl).not.toHaveBeenCalled();
    expect(emailService.sendJob).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'owner@example.com',
        template: 'admin-new-order',
        idempotencyKey: 'admin-new-order:order-id:admin-1',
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
      } as any,
      emailService as any,
      { resolve: jest.fn().mockResolvedValue([]) } as any,
      { createSystem: jest.fn().mockResolvedValue(undefined) } as any,
    );

    await service.sendOrderConfirmation(order.id);

    expect(emailService.sendJob).toHaveBeenCalledWith(
      expect.objectContaining({
        context: expect.objectContaining({
          orderCode: 'ORD000002',
          invoiceNumber: null,
          invoiceIssued: false,
          hasCustomerAccount: false,
        }),
      }),
    );
    const customerEmailJob = emailService.sendJob.mock.calls[0][0];
    expect(customerEmailJob.context).not.toHaveProperty('invoiceDownloadUrl');
    expect(invoiceService.buildDownloadUrl).not.toHaveBeenCalled();
  });

  it.each([
    ['FULL', 'order-refund-full', 'Invoice INV000123 refunded'],
    ['PARTIAL', 'order-refund-partial', 'Invoice INV000123 partially refunded'],
  ])(
    'keeps the original invoice number in %s refund email',
    async (refundType, template, subject) => {
      const refund = {
        id: `refund-${refundType}`,
        order_id: 'order-id',
        refund_type: refundType,
        refund_amount: 25,
        reason: 'Customer request',
        created_at: new Date('2026-08-18T00:00:00.000Z'),
        payment: null,
        items: [],
        order: {
          id: 'order-id',
          order_code: 'ORD000123',
          invoice_number: 'INV000123',
          email: 'customer@example.com',
          customer: null,
          address: null,
          payments: [],
          total_amount: 100,
        },
      } as any;
      const emailService = {
        sendJob: jest.fn().mockResolvedValue(undefined),
      };
      const notificationService = {
        createSystem: jest.fn().mockResolvedValue(undefined),
      };
      const service = new OrderNotificationService(
        {
          findRefundForNotification: jest.fn().mockResolvedValue(refund),
        } as any,
        emailService as any,
        { resolve: jest.fn().mockResolvedValue([]) } as any,
        notificationService as any,
      );

      await service.sendRefundNotification(refund.id);

      expect(emailService.sendJob).toHaveBeenCalledWith(
        expect.objectContaining({
          template,
          context: expect.objectContaining({
            orderCode: 'ORD000123',
            invoiceNumber: 'INV000123',
            subject,
          }),
        }),
      );
      expect(notificationService.createSystem).toHaveBeenCalledWith(
        expect.objectContaining({
          title: expect.stringContaining('INV000123'),
        }),
      );
    },
  );
});
