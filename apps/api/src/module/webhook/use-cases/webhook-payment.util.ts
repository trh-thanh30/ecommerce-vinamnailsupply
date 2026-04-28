import { Prisma } from '@prisma/client';
import Stripe from 'stripe';

const STRIPE_CURRENCY_SCALE = 100;

export function resolveStripePaymentAmount(intent: Stripe.PaymentIntent) {
  return (
    Number(intent.metadata.total_amount) ||
    intent.amount / STRIPE_CURRENCY_SCALE
  );
}

export function stripeGatewayData(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}
