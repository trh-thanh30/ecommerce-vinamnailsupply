import EmailConfig from '../email.config';

describe('email logo configuration', () => {
  const originalLogoUrl = process.env.EMAIL_LOGO_URL;
  const originalStorefrontUrl = process.env.EMAIL_STOREFRONT_URL;

  afterEach(() => {
    if (originalLogoUrl === undefined) {
      delete process.env.EMAIL_LOGO_URL;
    } else {
      process.env.EMAIL_LOGO_URL = originalLogoUrl;
    }
    if (originalStorefrontUrl === undefined) {
      delete process.env.EMAIL_STOREFRONT_URL;
    } else {
      process.env.EMAIL_STOREFRONT_URL = originalStorefrontUrl;
    }
  });

  it('uses EMAIL_LOGO_URL when it is configured', () => {
    process.env.EMAIL_LOGO_URL = 'https://example.com/custom-logo.png';

    expect(EmailConfig().logoUrl).toBe('https://example.com/custom-logo.png');
  });

  it('falls back to the public Moonshine logo', () => {
    delete process.env.EMAIL_LOGO_URL;

    expect(EmailConfig().logoUrl).toBe(
      'https://vinamnailsupply.co.uk/logo_pink_280.png',
    );
  });

  it('uses the configured storefront homepage for email links', () => {
    process.env.EMAIL_STOREFRONT_URL = 'https://shop.example.com/';

    expect(EmailConfig().storefrontUrl).toBe('https://shop.example.com/');
  });

  it('defaults email links to the public storefront, not localhost', () => {
    delete process.env.EMAIL_STOREFRONT_URL;

    expect(EmailConfig().storefrontUrl).toBe('https://vinamnailsupply.co.uk/');
  });
});
