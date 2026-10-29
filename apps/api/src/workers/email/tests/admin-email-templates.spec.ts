import mjml2html from 'mjml';
import { WorkerEmailService } from '../services/worker.service';

describe('Approved admin email templates', () => {
  const config = {
    host: 'localhost',
    port: 1025,
    secure: false,
    user: '',
    pass: '',
    from: 'test@example.com',
    adminUrl: 'https://admin.example.com/',
    logoUrl: 'https://shop.example.com/logo_pink.png',
    storefrontUrl: 'https://shop.example.com/',
    templatesPath: 'missing-templates',
  } as any;
  const base = {
    subject: 'Admin notification',
    adminLogoUrl: 'https://shop.example.com/logo_black.png',
    adminDarkLogoUrl: 'https://shop.example.com/logo_white_email.png',
    adminOrderUrl: 'https://admin.example.com/orders/ORD000001',
    orderCode: 'ORD000001',
    itemsShort: 2,
    items: [
      {
        name: '<script>alert(1)</script>',
        requestedQty: 2,
        availableQty: 1,
        shortQty: 1,
      },
    ],
    businessName: 'Example Nails Ltd',
    applicationId: 'DEMO-001',
    fullName: 'Alex Example',
    email: 'alex@example.com',
    phone: '07000 000000',
    postcode: 'L1 1AA',
    address: 'Liverpool',
    submittedAt: '2 Oct 2026, 16:30',
    message: '<script>unsafe</script>\nPlease contact us.',
    adminApplicationUrl: 'https://admin.example.com/wholesale-applications',
  };

  it.each(['admin-stock-alert', 'admin-wholesale-application'])(
    '%s renders the approved design without browser-only filters',
    async (name) => {
      const service = new WorkerEmailService(config, {} as any);
      const source = (service as any).getCompiledTemplate(name).render(base);
      const { html, errors } = await mjml2html(source, {
        validationLevel: 'strict',
      });
      expect(errors ?? []).toEqual([]);
      expect(html).toContain(base.adminLogoUrl);
      expect(html).toContain(base.adminDarkLogoUrl);
      expect(source).toContain('prefers-color-scheme: dark');
      expect(source).toContain('#D7EAF2');
      expect(source).toContain('admin-header');
      expect(source).not.toContain('filter:');
      expect(html).not.toContain('<script>');
      expect(html).toContain('&lt;script&gt;');
      expect(html).toContain(
        name === 'admin-stock-alert' ? 'Items short' : 'Application ID',
      );
      expect(html).toContain(
        name === 'admin-stock-alert'
          ? base.adminOrderUrl
          : base.adminApplicationUrl,
      );
    },
  );

  it('omits an absent wholesale message', () => {
    const service = new WorkerEmailService(config, {} as any);
    const source = (service as any)
      .getCompiledTemplate('admin-wholesale-application')
      .render({ ...base, message: '' });
    expect(source).not.toContain('>Message<');
  });

  it('supplies real stock shortages and encoded admin links without changing caller data', async () => {
    const service = new WorkerEmailService(config, {} as any);
    jest
      .spyOn(service as any, 'resolveContactEmail')
      .mockResolvedValue('help@example.com');
    const render = jest
      .spyOn(service as any, 'renderTemplate')
      .mockResolvedValue('<p>email</p>');
    jest.spyOn(service, 'sendEmail').mockResolvedValue(undefined);
    const context = {
      orderCode: 'ORD/000001',
      items: [
        { name: 'Rose', requestedQty: 5, availableQty: 2 },
        { name: 'File', requestedQty: 2, availableQty: 0 },
      ],
    };
    await service.sendTemplatedEmail(
      'admin@example.com',
      'admin-stock-alert',
      context,
    );
    expect(render.mock.calls[0][1]).toEqual(
      expect.objectContaining({
        adminLogoUrl: base.adminLogoUrl,
        adminDarkLogoUrl: base.adminDarkLogoUrl,
        adminOrderUrl: 'https://admin.example.com/orders/ORD%2F000001',
        itemsShort: 2,
        items: [
          { name: 'Rose', requestedQty: 5, availableQty: 2, shortQty: 3 },
          { name: 'File', requestedQty: 2, availableQty: 0, shortQty: 2 },
        ],
      }),
    );
    expect(context.items[0]).not.toHaveProperty('shortQty');
  });

  it('supplies logo assets and an encoded dashboard link for a new-order email', async () => {
    const service = new WorkerEmailService(config, {} as any);
    jest
      .spyOn(service as any, 'resolveContactEmail')
      .mockResolvedValue('help@example.com');
    const render = jest
      .spyOn(service as any, 'renderTemplate')
      .mockResolvedValue('<p>email</p>');
    jest.spyOn(service, 'sendEmail').mockResolvedValue(undefined);

    await service.sendTemplatedEmail('admin@example.com', 'admin-new-order', {
      orderCode: 'ORD/000001',
    });

    expect(render.mock.calls[0][1]).toEqual(
      expect.objectContaining({
        adminLogoUrl: base.adminLogoUrl,
        adminDarkLogoUrl: base.adminDarkLogoUrl,
        adminOrderUrl: 'https://admin.example.com/orders/ORD%2F000001',
      }),
    );
  });

  it('renders the approved new-order review layout with conditional totals', async () => {
    const service = new WorkerEmailService(config, {} as any);
    const source = (service as any)
      .getCompiledTemplate('admin-new-order')
      .render({
        ...base,
        createdAt: '2 Oct 2026, 16:30',
        orderStatus: 'CONFIRMED',
        paymentMethod: 'Card',
        paymentStatus: 'PAID',
        customerUsername: 'alex-example',
        customerEmail: 'alex@example.com',
        receiverName: 'Alex Example',
        receiverPhone: '07000 000000',
        shippingAddress: '1 Example Street, Liverpool',
        fulfillmentMethod: 'Delivery',
        fulfillmentAddress: '1 Example Street, Liverpool',
        zipCode: 'L1 1AA',
        orderNote: 'Leave with reception.',
        subtotal: '22.00',
        discountAmount: '2.00',
        shippingFee: '3.00',
        showVatLine: true,
        vatLabel: 'VAT',
        vatAmount: '4.17',
        totalAmount: '25.00',
        showPaymentBreakdown: true,
        paymentBreakdown: [{ method: 'Card', amount: '25.00' }],
        items: [
          {
            name: 'Demo Gel Polish',
            quantity: 2,
            unitPrice: '9.00',
            totalPrice: '18.00',
          },
        ],
      });
    const { html, errors } = await mjml2html(source, {
      validationLevel: 'strict',
    });

    expect(errors ?? []).toEqual([]);
    expect(source).toContain('admin-header');
    expect(source).toContain(base.adminLogoUrl);
    expect(source).toContain(base.adminDarkLogoUrl);
    expect(source).toContain('CUSTOMER &amp; DELIVERY');
    expect(source).toContain('Payment breakdown');
    expect(source).toContain('>VAT<');
    expect(source).toContain(`href='${base.adminOrderUrl}'`);
    expect(source).toContain('#D7EAF2');
    expect(html).toContain(base.adminOrderUrl);
  });

  it('keeps long product names readable on narrow email clients', () => {
    const service = new WorkerEmailService(config, {} as any);
    const source = (service as any)
      .getCompiledTemplate('admin-new-order')
      .render({
        ...base,
        items: [
          {
            name: 'Liner Moonshine 037 Hema TPO Free',
            quantity: 1,
            unitPrice: '6.00',
            totalPrice: '6.00',
          },
        ],
      });

    expect(source).toContain('.admin-item-unit { display: none !important; }');
    expect(source).toContain(
      '.admin-item-unit-price { display: block !important;',
    );
    expect(source).toContain('class="admin-item-unit"');
    expect(source).toContain('class="admin-item-unit-price"');
    expect(source).toContain('class="admin-item-qty"');
    expect(source).toContain('class="admin-item-total"');
  });

  it('renders the approved payment-required email with a mobile-safe Stripe CTA', async () => {
    const service = new WorkerEmailService(config, {} as any);
    const stripePaymentLinkUrl = 'https://checkout.stripe.com/pay/cs_test_123';
    const source = (service as any)
      .getCompiledTemplate('order-payment-link')
      .render({
        ...base,
        logoUrl: config.logoUrl,
        stripePaymentLinkUrl,
        createdAt: '3 Oct 2026, 09:30',
        orderStatus: 'PENDING',
        paymentMethod: 'Stripe payment link',
        paymentStatus: 'PENDING',
        receiverName: 'Alex Example',
        receiverPhone: '07000 000000',
        shippingAddress: '1 Example Street, Liverpool',
        fulfillmentMethod: 'Delivery',
        fulfillmentAddress: '1 Example Street, Liverpool',
        zipCode: 'L1 1AA',
        subtotal: '22.00',
        discountAmount: '0.00',
        shippingFee: '3.00',
        showVatLine: true,
        vatLabel: 'VAT',
        vatAmount: '4.17',
        totalAmount: '25.00',
        items: [
          {
            name: 'Liner Moonshine 037 Hema TPO Free',
            quantity: 1,
            unitPrice: '6.00',
            totalPrice: '6.00',
          },
        ],
      });
    const { html, errors } = await mjml2html(source, {
      validationLevel: 'strict',
    });

    expect(errors ?? []).toEqual([]);
    expect(source).toContain('Payment required');
    expect(source).toContain('font-weight:700;line-height:1.4;');
    expect(source).toContain('@media only screen and (min-width: 481px)');
    expect(source).toContain(
      '.payment-items td { font-size: 14px !important; }',
    );
    expect(source).toContain(
      '.payment-panel { background-color: transparent !important; border: 0 !important; border-radius: 0 !important; padding: 0 !important; }',
    );
    expect(source).toContain(
      'background-color="#FFFFFF" padding="32px 24px 28px"',
    );
    expect(source).toContain(`href="${stripePaymentLinkUrl}"`);
    expect(source).toContain('class="payment-item-unit"');
    expect(source).toContain('class="payment-item-unit-price"');
    expect(source).toContain(
      '.payment-item-unit { display: none !important; }',
    );
    expect(source).toContain('.payment-status-pending');
    expect(source).toContain(
      '.payment-status-pending, .payment-status-unpaid { background-color: transparent !important; border: 0 !important; border-radius: 0 !important; padding: 0 !important; }',
    );
    expect(source).toContain('class="payment-customer-column"');
    expect(source).toContain('width="100%"');
    expect(source).toContain('Customer: <strong>');
    expect(source).toContain('Fulfillment: <strong>');
    expect(html).toContain('Delivery');
    expect(source.indexOf('Customer: <strong>')).toBeLessThan(
      source.indexOf('>Order Information<'),
    );
    expect(source).not.toContain('class="payment-payment-column"');
    expect(source).not.toContain('>Method</div><strong>Stripe payment link');
    expect(source).not.toContain('{{paymentMethod}}');
    expect(source).not.toContain('>Status</div><strong>PENDING</strong>');
    expect(source).not.toContain(
      '.payment-customer-column, .payment-payment-column { display: block !important;',
    );
    expect(source).toContain('border-top="1px solid #F8C6E1"');
    expect(source.match(/border-top="1px solid #F8C6E1"/g)?.length).toBe(3);
    expect(source).toContain(
      '<mj-section background-color="#FFFFFF" border-top="1px solid #F8C6E1" padding="0" css-class="payment-row"><mj-column><mj-spacer height="1px" /></mj-column></mj-section>',
    );
    expect(source).toContain(
      '<mj-section border-radius="0 0 11px 11px" background-color="#FFFFFF" padding="24px 24px 28px" css-class="payment-row">',
    );
    expect(source).not.toContain(
      '<mj-section background-color="#FAF8F9" border-top="1px solid #EEEAED"',
    );
    expect(html).toContain(stripePaymentLinkUrl);
    expect(html).toContain('Liner Moonshine 037 Hema TPO Free');
  });

  it('renders a payment-received email without a Stripe payment action', async () => {
    const service = new WorkerEmailService(config, {} as any);
    const source = (service as any)
      .getCompiledTemplate('order-payment-received')
      .render({
        ...base,
        logoUrl: config.logoUrl,
        createdAt: '3 Oct 2026, 09:30',
        orderStatus: 'PENDING',
        paymentMethod: 'Stripe payment link',
        paymentStatus: 'PAID',
        receiverName: 'Alex Example',
        receiverPhone: '07000 000000',
        shippingAddress: '1 Example Street, Liverpool',
        fulfillmentMethod: 'Delivery',
        fulfillmentAddress: '1 Example Street, Liverpool',
        zipCode: 'L1 1AA',
        subtotal: '22.00',
        discountAmount: '0.00',
        shippingFee: '3.00',
        showVatLine: true,
        vatLabel: 'VAT',
        vatAmount: '4.17',
        totalAmount: '25.00',
        items: [
          {
            name: 'Liner Moonshine 037 Hema TPO Free',
            quantity: 1,
            unitPrice: '6.00',
            totalPrice: '6.00',
          },
        ],
      });
    const { html, errors } = await mjml2html(source, {
      validationLevel: 'strict',
    });

    expect(errors ?? []).toEqual([]);
    expect(source).toContain('Payment received');
    expect(source).toContain('font-weight:700;line-height:1.4;');
    expect(source).toContain('@media only screen and (min-width: 481px)');
    expect(source).toContain(
      '.payment-items td { font-size: 14px !important; }',
    );
    expect(source).toContain(
      '.payment-panel { background-color: transparent !important; border: 0 !important; border-radius: 0 !important; padding: 0 !important; }',
    );
    expect(source).toContain(
      'background-color="#FFFFFF" padding="32px 24px 28px"',
    );
    expect(source).toContain('Pending review');
    expect(source).toContain('white-space:nowrap');
    expect(source).toContain('Stripe · Paid');
    expect(source).toContain(
      '.payment-status-review, .payment-status-paid { background-color: transparent !important; border: 0 !important; border-radius: 0 !important; padding: 0 !important; }',
    );
    expect(source).not.toContain('Â·');
    expect(source).toContain('class="payment-item-unit"');
    expect(source).toContain(
      '.payment-item-unit { display: none !important; }',
    );
    expect(source).toContain('class="payment-customer-column"');
    expect(source).toContain('width="100%"');
    expect(source).toContain('Customer: <strong>');
    expect(source).toContain('Fulfillment: <strong>');
    expect(html).toContain('Delivery');
    expect(source.indexOf('Customer: <strong>')).toBeLessThan(
      source.indexOf('>Order Information<'),
    );
    expect(source).not.toContain('class="payment-payment-column"');
    expect(source).not.toContain('>Method</div><strong>Stripe payment link');
    expect(source).not.toContain('{{paymentMethod}}');
    expect(source).not.toContain('>Status</div><strong>PAID</strong>');
    expect(source).not.toContain(
      '.payment-customer-column, .payment-payment-column { display: block !important;',
    );
    expect(source).toContain('border-top="1px solid #F8C6E1"');
    expect(source.match(/border-top="1px solid #F8C6E1"/g)?.length).toBe(3);
    expect(source).toContain(
      '<mj-section background-color="#FFFFFF" padding="12px 24px 0" css-class="payment-row"><mj-column><mj-spacer height="1px" /></mj-column></mj-section>',
    );
    expect(source).toContain(
      '<mj-section border-radius="0 0 11px 11px" background-color="#FFFFFF" border-top="1px solid #F8C6E1" padding="24px 24px 28px" css-class="payment-row payment-footer">',
    );
    expect(source).not.toContain('Pay securely with Stripe');
    expect(source).not.toContain('stripePaymentLinkUrl');
    expect(html).not.toContain('checkout.stripe.com');
  });
});
