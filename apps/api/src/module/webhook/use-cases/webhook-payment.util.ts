import { payment_status, Prisma } from '@prisma/client';
import Stripe from 'stripe';

const STRIPE_CURRENCY_SCALE = 100;
export const DUPLICATE_PAYMENT_STATUS = 'DUPLICATE' as payment_status;

export function resolveStripePaymentAmount(intent: Stripe.PaymentIntent) {
  return (
    Number(intent.metadata.total_amount) ||
    intent.amount / STRIPE_CURRENCY_SCALE
  );
}

export function stripeGatewayData(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}

export function duplicateStripeGatewayData(
  value: unknown,
  duplicateOfPaymentId: string | null | undefined,
): Prisma.InputJsonValue {
  return {
    provider: 'stripe',
    duplicate_payment: true,
    duplicate_of_payment_id: duplicateOfPaymentId ?? null,
    original_gateway_data: value,
  } as Prisma.InputJsonValue;
}
