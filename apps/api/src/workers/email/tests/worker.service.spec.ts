import { WorkerEmailService } from '../services/worker.service';
import mjml2html from 'mjml';

describe('WorkerEmailService template resolution', () => {
  const emailConfig = {
    host: 'localhost',
    port: 1025,
    secure: false,
    user: 'smtp@example.com',
    pass: '',
    from: 'test@example.com',
    adminUrl: 'http://localhost:3002',
    logoUrl: 'https://example.com/brand/logo.png',
    storefrontUrl: 'https://shop.example.com/',
    templatesPath: 'missing-email-templates',
  } as any;

  it('finds an MJML template in the application fallback directory', () => {
    const service = new WorkerEmailService(emailConfig, {} as any);

    const template = (service as any).getCompiledTemplate('verification');

    expect(template.engine).toBe('mjml');
    expect(template.render({ code: '123456' })).toContain('123456');
  });

  it('renders the approved verification copy with a public logo URL', async () => {
    const service = new WorkerEmailService(emailConfig, {} as any);
    const template = (service as any).getCompiledTemplate('verification');

    const markup = template.render({
      subject: 'Verify your email',
      to: 'customer@example.com',
      code: '123456',
      ttl: 15,
      year: 2026,
      contactEmail: 'help@example.com',
      logoUrl: emailConfig.logoUrl,
      storefrontUrl: emailConfig.storefrontUrl,
    });
    const { html, errors } = await mjml2html(markup, {
      minify: false,
      validationLevel: 'strict',
    });

    expect(errors ?? []).toEqual([]);
    expect(html).toContain('https://example.com/brand/logo.png');
    expect(html).toContain('href="https://shop.example.com/"');
    expect(html).not.toContain('border-bottom:2px solid #EEEAED');
    expect(html).not.toContain('cid:');
    expect(html).toContain('Moonshine Gel &amp; Polish');
    expect(html).toContain('Verify Your Account');
    expect(html).toContain('123456');
    expect(html).toContain('customer@example.com');
    expect(html).toContain('help@example.com');
    expect(html).not.toContain('Moonshie');
  });

  it('renders password recovery in the verification email design', async () => {
    const service = new WorkerEmailService(emailConfig, {} as any);
    const template = (service as any).getCompiledTemplate('forgot-password');

    const markup = template.render({
      subject: 'Reset your password',
      to: 'customer@example.com',
      code: '654321',
      ttl: 15,
      year: 2026,
      contactEmail: 'help@example.com',
      logoUrl: emailConfig.logoUrl,
      storefrontUrl: emailConfig.storefrontUrl,
    });
    const { html, errors } = await mjml2html(markup, {
      minify: false,
      validationLevel: 'strict',
    });

    expect(errors ?? []).toEqual([]);
    expect(markup).toContain('css-class="email-card"');
    expect(markup).toContain('prefers-color-scheme: dark');
    expect(html).toContain('https://example.com/brand/logo.png');
    expect(html).toContain('href="https://shop.example.com/"');
    expect(html).toContain('Reset Your Password');
    expect(markup).toMatch(
      /password for:<br\s*\/>\s*<span[^>]*>customer@example\.com<\/span><br\s*\/>\s*Enter the code below to continue\./,
    );
    expect(html).toContain('Your password reset code');
    expect(html).toContain('654321');
    expect(html).toContain('15 minutes');
    expect(html).toContain('customer@example.com');
    expect(html).toContain('help@example.com');
    expect(html).not.toContain('Moonshie');
  });

  it('renders order confirmation with a real tracking link only when available', async () => {
    const service = new WorkerEmailService(emailConfig, {} as any);
    const template = (service as any).getCompiledTemplate('order-confirmation');
    const base = {
      subject: 'Order ORD000001 confirmation',
      orderCode: 'ORD000001',
      createdAt: '30 Sep 2026, 10:30',
      orderStatus: 'PENDING',
      invoiceIssued: false,
      invoiceNumber: null,
      items: [
        {
          name: 'Demo Gel Polish',
          quantity: 2,
          unitPrice: '9.00',
          totalPrice: '18.00',
        },
      ],
      subtotal: '18.00',
      shippingFee: '3.00',
      discountAmount: '0.00',
      showVatLine: false,
      vatLabel: 'VAT',
      vatAmount: '3.50',
      totalAmount: '21.00',
      receiverName: 'Alex Example',
      receiverPhone: '07000 000000',
      shippingAddress: '1 Example Street',
      zipCode: 'L1 1AA',
      orderNote: null,
      paymentMethod: 'Cash on delivery',
      paymentStatus: 'PENDING',
      showPaymentBreakdown: false,
      paymentBreakdown: [],
      stripePaymentLinkUrl: null,
      orderTrackingUrl: 'https://shop.example.com/profile/orders/ORD000001',
      logoUrl: emailConfig.logoUrl,
      storefrontUrl: emailConfig.storefrontUrl,
      contactEmail: 'help@example.com',
      year: 2026,
    };
    const codMarkup = template.render(base);
    const cod = await mjml2html(codMarkup, { validationLevel: 'strict' });
    expect(cod.errors).toEqual([]);
    expect(codMarkup).toMatch(
      /Address:\s*<strong>1 Example Street,\s*L1 1AA<\/strong>/,
    );
    const pickupMarkup = template.render({
      ...base,
      isPickup: true,
      shippingAddress: 'In-store pickup',
      zipCode: 'B40 1NT',
    });
    expect(pickupMarkup).toMatch(/Customer:\s*<strong>Alex Example<\/strong>/);
    expect(pickupMarkup).toMatch(
      /Fulfillment:\s*<strong>In-store pickup<\/strong>/,
    );
    expect(pickupMarkup).not.toContain('B40 1NT');
    expect(pickupMarkup).not.toContain('Address:');
    expect(cod.html).toContain('Your&nbsp;order&nbsp;is&nbsp;confirmed');
    expect(cod.html).toMatch(
      /class="email-title"[\s\S]*?<div[^>]*style="[^"]*white-space:\s*nowrap[^"]*word-break:\s*normal[^"]*overflow-wrap:\s*normal/i,
    );
    expect(cod.html).toMatch(
      /@media only screen and \(max-width:479px\)[\s\S]*?\.email-title div\s*\{[^}]*font-size:\s*22px\s*!important/i,
    );
    expect(cod.html).toContain('https://example.com/brand/logo.png');
    expect(cod.html).toContain('Moonshine Gel &amp; Polish');
    expect(cod.html).toContain('PENDING');
    expect(cod.html).toContain('Demo Gel Polish');
    expect(cod.html).toContain('Returns &amp; Warranty Policy');
    expect(cod.html).not.toContain('Invoice number');
    expect(cod.html).not.toContain('Pay securely with Stripe');
    expect(cod.html).toContain('Track your order');
    expect(codMarkup).toMatch(/css-class=['"]email-cta['"]/);
    expect(codMarkup).toMatch(/class=['"]email-summary-panel['"]/);
    expect(codMarkup).not.toContain('background:#FFF9FC');
    expect(codMarkup).not.toContain('border:1px solid #F8C6E1');
    expect(codMarkup).toContain('border-bottom:1px solid #F8C6E1;');
    expect(codMarkup).toMatch(/css-class=['"]email-row email-separator['"]/);
    expect(codMarkup).not.toContain(
      'background-color="#FAF8F9" border-top="1px solid #EEEAED"',
    );
    expect(codMarkup).not.toContain('<mj-divider border-color="#EEEAED"');
    expect(codMarkup.indexOf('>Delivering To<')).toBeLessThan(
      codMarkup.indexOf('>Order Information<'),
    );
    expect(cod.html).toMatch(/class="[^"]*email-cta[^"]*"/);
    expect(cod.html).toMatch(
      /@media\s*\(prefers-color-scheme:\s*dark\)[\s\S]*?\.email-cta a\s*\{\s*color:\s*#ffffff\s*!important/i,
    );
    expect(cod.html).toContain(
      'href="https://shop.example.com/profile/orders/ORD000001"',
    );
    expect(cod.html).not.toContain('href="#"');
    expect(cod.html).not.toContain('Moonshie');
    expect(cod.html).toMatch(
      /@media[^{}]*max-width:\s*479px[\s\S]*?\.payment-mobile[^{]*\{[^}]*text-align:\s*left\s*!important/i,
    );
    expect(cod.html.match(/class="[^"]*payment-mobile[^"]*"/g)).toHaveLength(2);

    const stripeMarkup = template.render({
      ...base,
      orderStatus: 'COMPLETED',
      paymentStatus: 'PAID',
      showPaymentBreakdown: true,
      paymentBreakdown: [{ method: 'Stripe', amount: '21.00' }],
      invoiceIssued: true,
      invoiceNumber: 'INV000001',
      discountAmount: '2.00',
      showVatLine: true,
      stripePaymentLinkUrl: 'https://checkout.stripe.test/session',
      orderTrackingUrl: null,
    });
    const stripe = await mjml2html(stripeMarkup, { validationLevel: 'strict' });
    expect(stripe.errors).toEqual([]);
    expect(stripe.html).toContain('Invoice number');
    expect(stripe.html).toContain('INV000001');
    expect(stripe.html).toMatch(/VAT\s+\(included\)/);
    expect(stripe.html).toContain('Discount');
    expect(stripe.html).toContain(
      'href="https://checkout.stripe.test/session"',
    );
    expect(stripe.html).not.toContain('Track your order');
    expect(stripe.html).not.toContain('href="#"');
    expect(stripe.html.match(/class="[^"]*payment-mobile[^"]*"/g)).toHaveLength(
      3,
    );
  });

  it('renders the invoice with its current download link and configured branding', async () => {
    const service = new WorkerEmailService(emailConfig, {} as any);
    const template = (service as any).getCompiledTemplate('order-invoice');
    const markup = template.render({
      subject: 'Invoice INV000001 for order ORD000001',
      invoiceNumber: 'INV000001',
      invoiceDate: '30 Sep 2026',
      orderCode: 'ORD000001',
      receiverName: 'Alex Example',
      totalAmount: '25.00',
      invoiceDownloadUrl: 'https://shop.example.com/invoice.pdf?token=demo',
      logoUrl: emailConfig.logoUrl,
      storefrontUrl: emailConfig.storefrontUrl,
      contactEmail: 'help@example.com',
      year: 2026,
    });
    const { html, errors } = await mjml2html(markup, {
      minify: false,
      validationLevel: 'strict',
    });

    expect(errors).toEqual([]);
    expect(html).toContain('Your invoice is ready');
    expect(html).toContain('INV000001');
    expect(html).toContain('#ORD000001');
    expect(html).toContain('30 Sep 2026');
    expect(html).toContain('25.00');
    expect(html).toContain('Download invoice PDF');
    expect(html).toContain(
      'href="https://shop.example.com/invoice.pdf?token&#x3D;demo"',
    );
    expect(html).toContain('https://example.com/brand/logo.png');
    expect(html).toContain('mailto:help@example.com');
    expect(html).toContain('Moonshine Gel &amp; Polish');
    expect(html).not.toContain('Moonshie');
    expect(html).not.toMatch(/\{\{[^}]+\}\}/);
  });

  it('builds the order detail URL only for a registered customer', async () => {
    const prisma = {
      storefrontSetting: { findUnique: jest.fn().mockResolvedValue(null) },
    } as any;
    const service = new WorkerEmailService(emailConfig, prisma);
    const renderTemplate = jest
      .spyOn(service as any, 'renderTemplate')
      .mockResolvedValue('<p>email</p>');
    jest.spyOn(service, 'sendEmail').mockResolvedValue();

    await service.sendTemplatedEmail(
      'customer@example.com',
      'order-confirmation',
      {
        orderCode: 'ORD000001',
        hasCustomerAccount: true,
        subject: 'Order ORD000001 confirmation',
      },
    );
    await service.sendTemplatedEmail(
      'guest@example.com',
      'order-confirmation',
      {
        orderCode: 'ORD000002',
        hasCustomerAccount: false,
        subject: 'Order ORD000002 confirmation',
      },
    );

    expect(renderTemplate.mock.calls[0][1]).toEqual(
      expect.objectContaining({
        orderTrackingUrl: 'https://shop.example.com/profile/orders/ORD000001',
      }),
    );
    expect(renderTemplate.mock.calls[1][1]).toEqual(
      expect.objectContaining({ orderTrackingUrl: null }),
    );
  });

  it('uses the configured logo and homepage URLs without attaching an image', async () => {
    const prisma = {
      storefrontSetting: { findUnique: jest.fn().mockResolvedValue(null) },
    } as any;
    const service = new WorkerEmailService(emailConfig, prisma);
    const renderTemplate = jest
      .spyOn(service as any, 'renderTemplate')
      .mockResolvedValue('<img src="https://example.com/brand/logo.png">');
    const sendEmail = jest.spyOn(service, 'sendEmail').mockResolvedValue();

    await service.sendTemplatedEmail('customer@example.com', 'verification', {
      code: '123456',
      ttl: 15,
      subject: 'Verify your email',
    });

    expect(sendEmail).toHaveBeenCalledWith(
      'customer@example.com',
      expect.stringMatching(
        /^Verify your email · \d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} UTC$/,
      ),
      '',
      expect.stringContaining('https://example.com/brand/logo.png'),
    );
    expect(renderTemplate).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        logoUrl: emailConfig.logoUrl,
        storefrontUrl: emailConfig.storefrontUrl,
      }),
    );
  });

  it('uses the UTC send time rather than a reference or OTP in the verification subject', async () => {
    const prisma = {
      storefrontSetting: { findUnique: jest.fn().mockResolvedValue(null) },
    } as any;
    const service = new WorkerEmailService(emailConfig, prisma);
    jest
      .spyOn(service as any, 'renderTemplate')
      .mockResolvedValue('<p>email</p>');
    const sendEmail = jest.spyOn(service, 'sendEmail').mockResolvedValue();

    jest.useFakeTimers({ now: new Date('2026-10-01T12:34:56.000Z') });
    try {
      await service.sendTemplatedEmail('customer@example.com', 'verification', {
        code: '123456',
        subject: 'Verify your email to complete registration',
      });

      jest.setSystemTime(new Date('2026-10-01T12:34:57.000Z'));
      await service.sendTemplatedEmail('customer@example.com', 'verification', {
        code: '123456',
        subject: 'Verify your email to complete registration',
      });
    } finally {
      jest.useRealTimers();
    }

    const subjects = sendEmail.mock.calls.map((call) => call[1]);
    expect(subjects).toEqual([
      'Verify your email to complete registration · 2026-10-01 12:34:56 UTC',
      'Verify your email to complete registration · 2026-10-01 12:34:57 UTC',
    ]);
    expect(subjects.every((subject) => !subject.includes('123456'))).toBe(true);
  });

  it('adds the UTC send time to password reset subjects without exposing the code', async () => {
    const prisma = {
      storefrontSetting: { findUnique: jest.fn().mockResolvedValue(null) },
    } as any;
    const service = new WorkerEmailService(emailConfig, prisma);
    jest
      .spyOn(service as any, 'renderTemplate')
      .mockResolvedValue('<p>email</p>');
    const sendEmail = jest.spyOn(service, 'sendEmail').mockResolvedValue();

    jest.useFakeTimers({ now: new Date('2026-10-01T12:34:56.000Z') });
    try {
      await service.sendTemplatedEmail(
        'customer@example.com',
        'forgot-password',
        {
          code: '654321',
          subject: 'Reset your password',
        },
      );
    } finally {
      jest.useRealTimers();
    }

    expect(sendEmail).toHaveBeenCalledWith(
      'customer@example.com',
      'Reset your password · 2026-10-01 12:34:56 UTC',
      '',
      '<p>email</p>',
    );
  });

  it('renders the current storefront contact email instead of a hardcoded address', async () => {
    const prisma = {
      storefrontSetting: {
        findUnique: jest.fn().mockResolvedValue({
          footer_config: { email: 'current-contact@example.com' },
        }),
      },
    } as any;
    const service = new WorkerEmailService(emailConfig, prisma);
    jest
      .spyOn(service as any, 'renderTemplate')
      .mockImplementation(
        (_template: unknown, context: { contactEmail: string }) =>
          Promise.resolve(`<p>${context.contactEmail}</p>`),
      );
    const sendEmail = jest
      .spyOn(service, 'sendEmail')
      .mockResolvedValue(undefined);

    await service.sendTemplatedEmail('customer@example.com', 'verification', {
      code: '123456',
      subject: 'Verify your email',
    });

    expect(prisma.storefrontSetting.findUnique).toHaveBeenCalledWith({
      where: { id: 'default' },
      select: { footer_config: true },
    });
    expect(sendEmail).toHaveBeenCalledWith(
      'customer@example.com',
      expect.stringMatching(
        /^Verify your email · \d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} UTC$/,
      ),
      '',
      expect.stringContaining('current-contact@example.com'),
    );
  });

  it('falls back to the public storefront contact instead of the SMTP credential', async () => {
    const prisma = {
      storefrontSetting: {
        findUnique: jest.fn().mockResolvedValue(null),
      },
    } as any;
    const service = new WorkerEmailService(emailConfig, prisma);
    jest
      .spyOn(service as any, 'renderTemplate')
      .mockImplementation(
        (_template: unknown, context: { contactEmail: string }) =>
          Promise.resolve(`<p>${context.contactEmail}</p>`),
      );
    const sendEmail = jest
      .spyOn(service, 'sendEmail')
      .mockResolvedValue(undefined);

    await service.sendTemplatedEmail('customer@example.com', 'verification', {
      code: '123456',
      subject: 'Verify your email',
    });

    expect(sendEmail).toHaveBeenCalledWith(
      'customer@example.com',
      expect.stringMatching(
        /^Verify your email · \d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} UTC$/,
      ),
      '',
      expect.stringContaining('admin@vinamnailsupply.co.uk'),
    );
    expect(sendEmail).not.toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      expect.anything(),
      expect.stringContaining('smtp@example.com'),
    );
  });
});
