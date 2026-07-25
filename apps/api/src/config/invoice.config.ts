import { registerAs } from '@nestjs/config';

const trimTrailingSlash = (value: string) => value.replace(/\/$/, '');

export default registerAs('invoice', () => {
  const publicApiUrl = process.env.PUBLIC_API_URL
    ? trimTrailingSlash(process.env.PUBLIC_API_URL)
    : `http://localhost:${process.env.PORT ?? '3000'}/api/v1`;

  return {
    publicApiUrl,
    tokenSecret:
      process.env.INVOICE_TOKEN_SECRET ||
      process.env.JWT_SECRET ||
      process.env.JWT_ACCESS_SECRET ||
      'invoice-secret',
    rendererUrl: process.env.PDF_RENDERER_URL
      ? trimTrailingSlash(process.env.PDF_RENDERER_URL)
      : undefined,
    chromiumExecutablePath: process.env.PUPPETEER_EXECUTABLE_PATH,
    defaultTemplate: process.env.INVOICE_TEMPLATE ?? 'default',
  };
});
