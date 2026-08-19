import { WorkerEmailService } from './worker.service';

describe('WorkerEmailService template resolution', () => {
  const emailConfig = {
    host: 'localhost',
    port: 1025,
    secure: false,
    user: 'smtp@example.com',
    pass: '',
    from: 'test@example.com',
    adminUrl: 'http://localhost:3002',
    templatesPath: 'missing-email-templates',
  } as any;

  it('finds an MJML template in the application fallback directory', () => {
    const service = new WorkerEmailService(emailConfig, {} as any);

    const template = (service as any).getCompiledTemplate('verification');

    expect(template.engine).toBe('mjml');
    expect(template.render({ code: '123456' })).toContain('123456');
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
      'Verify your email',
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
      'Verify your email',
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
