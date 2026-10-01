import { WorkerEmailService } from './worker.service';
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
