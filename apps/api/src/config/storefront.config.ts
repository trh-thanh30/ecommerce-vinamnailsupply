import { registerAs } from '@nestjs/config';

export default registerAs('storefront', () => ({
  internalUrl: process.env.STOREFRONT_INTERNAL_URL ?? process.env.FRONTEND_URL,
  revalidationSecret: process.env.STOREFRONT_REVALIDATION_SECRET,
}));
