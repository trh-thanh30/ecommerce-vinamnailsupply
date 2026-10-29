import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import Handlebars from 'handlebars';
import { WorkerEmailService } from '../../../workers/email/services/worker.service';

type MjmlCompiler = (
  source: string,
  options: Record<string, unknown>,
) => Promise<{ html: string; errors: unknown[] }>;

// MJML's minifier uses dynamic imports unavailable in the default Jest VM.
// Keep real MJML rendering/validation and omit only HTML minification in this suite.
jest.mock('mjml', () => {
  const compile = jest.requireActual<MjmlCompiler>('mjml');
  return {
    __esModule: true,
    default: (source: string, options: Record<string, unknown>) =>
      compile(source, { ...options, minify: false }),
  };
});
const mjml2html = jest.requireMock<{ default: MjmlCompiler }>('mjml').default;

describe('Wholesale review email template', () => {
  const render = Handlebars.compile(
    readFileSync(
      join(__dirname, '../templates/wholesale-application-reviewed.mjml.hbs'),
      'utf8',
    ),
  );
  const context = {
    subject: 'Wholesale application update',
    fullName: '<script>Alice</script>',
    businessName: 'Alice Nails',
    storefrontUrl: 'https://shop.example.com/',
    logoUrl: 'https://shop.example.com/logo.png',
    contactEmail: 'help@example.com',
    year: 2026,
  };

  it.each([true, false])(
    'renders approved=%s as valid responsive email and escapes applicant text',
    async (approved) => {
      const { html, errors } = await mjml2html(
        render({ ...context, approved, hasCustomer: true }),
        { validationLevel: 'strict' },
      );
      expect(errors ?? []).toEqual([]);
      expect(html).toContain('&lt;script&gt;Alice&lt;/script&gt;');
      expect(html).not.toContain('<script>');
      expect(html).toContain('Alice Nails');
      expect(html).toContain('mailto:help@example.com');
      expect(html).toContain(
        approved ? 'Wholesale pricing is now enabled' : 'unable to approve',
      );
      expect(html).not.toContain(
        approved ? 'unable to approve' : 'Wholesale pricing is now enabled',
      );
    },
  );

  it('asks an unlinked approved applicant to link their account instead of claiming pricing is active', () => {
    const source = render({ ...context, approved: true, hasCustomer: false });
    expect(source).toContain('link your approved application');
    expect(source).not.toContain('Wholesale pricing is now enabled');
  });

  it('loads the new template through the email worker and supplies configured branding and contact details', async () => {
    const config = {
      host: 'localhost',
      port: 1025,
      secure: false,
      user: '',
      pass: '',
      from: 'test@example.com',
      adminUrl: 'https://admin.example.com',
      logoUrl: context.logoUrl,
      storefrontUrl: context.storefrontUrl,
      templatesPath: 'src/module/email/templates',
    };
    const prisma = {
      storefrontSetting: {
        findUnique: jest.fn().mockResolvedValue({
          footer_config: { email: context.contactEmail },
        }),
      },
    };
    // Only contact lookup is needed; SMTP delivery is replaced below.

    const worker = new WorkerEmailService(config, prisma as never);
    const send = jest.spyOn(worker, 'sendEmail').mockResolvedValue(undefined);
    await worker.sendTemplatedEmail(
      'alice@example.com',
      'wholesale-application-reviewed',
      {
        subject: context.subject,
        fullName: 'Alice',
        businessName: context.businessName,
        approved: true,
        hasCustomer: true,
      },
    );
    const delivery = send.mock.calls[0];
    expect(delivery?.[0]).toBe('alice@example.com');
    expect(delivery?.[1]).toBe(context.subject);
    expect(delivery?.[3]).toContain(context.logoUrl);
    expect(delivery?.[3]).toContain(`mailto:${context.contactEmail}`);
    expect(delivery?.[3]).toContain('Wholesale pricing is now enabled');
  });
});
