import { registerAs } from '@nestjs/config';

// register the database config
export default registerAs('stripe', () => {
  return {
    secretKey: process.env.STRIPE_SECRET_KEY || '',
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
    frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3001',
  };
});
