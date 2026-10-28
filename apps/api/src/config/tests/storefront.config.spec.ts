import storefrontConfig from '../storefront.config';

describe('storefront configuration', () => {
  const originalInternalUrl = process.env.STOREFRONT_INTERNAL_URL;
  const originalFrontendUrl = process.env.FRONTEND_URL;
  const originalSecret = process.env.STOREFRONT_REVALIDATION_SECRET;

  afterEach(() => {
    restoreEnv('STOREFRONT_INTERNAL_URL', originalInternalUrl);
    restoreEnv('FRONTEND_URL', originalFrontendUrl);
    restoreEnv('STOREFRONT_REVALIDATION_SECRET', originalSecret);
  });

  it('prefers the internal Docker URL over the public frontend URL', () => {
    process.env.STOREFRONT_INTERNAL_URL = 'http://storefront:3000';
    process.env.FRONTEND_URL = 'https://shop.example.com';

    expect(storefrontConfig().internalUrl).toBe('http://storefront:3000');
  });

  it('falls back to FRONTEND_URL outside the Docker network', () => {
    delete process.env.STOREFRONT_INTERNAL_URL;
    process.env.FRONTEND_URL = 'http://localhost:3001';

    expect(storefrontConfig().internalUrl).toBe('http://localhost:3001');
  });

  it('exposes the revalidation secret through typed config', () => {
    process.env.STOREFRONT_REVALIDATION_SECRET = 'a'.repeat(32);

    expect(storefrontConfig().revalidationSecret).toBe('a'.repeat(32));
  });
});

function restoreEnv(key: string, value: string | undefined): void {
  if (value === undefined) {
    delete process.env[key];
    return;
  }
  process.env[key] = value;
}
