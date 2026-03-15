import { registerAs } from '@nestjs/config';

// register the database config
export default registerAs('stripe', () => {
  // Use DATABASE_URL if provided, otherwise construct from individual components
  return {
    secretKey: process.env.STRIPE_SECRET_KEY,
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
  };
});
