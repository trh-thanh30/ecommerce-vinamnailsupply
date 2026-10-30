import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('partially paid single payments can be marked fully paid', async () => {
  const [state, card, dialog] = await Promise.all([
    readFile('app/features/orders/detail/use-order-detail-state.ts', 'utf8'),
    readFile('app/features/orders/detail/components/OrderPaymentCard.tsx', 'utf8'),
    readFile('app/features/orders/components/ConfirmPaymentDialog.tsx', 'utf8'),
  ]);

  assert.match(state, /paymentSummary\.status !== 'PAID'/);
  assert.match(state, /paymentSummary\.status !== 'PARTIALLY_PAID'/);
  assert.doesNotMatch(state, /latestPayment\?\.status !== 'PAID'/);
  assert.match(card, /paymentSummary\.status === 'PARTIALLY_PAID'/);
  assert.match(card, /Mark as paid/);
  assert.match(dialog, /remainingAmount/);
  assert.match(dialog, /Outstanding balance/);
});

test('pending Stripe payments expose a manual mark-paid action beside the payment link', async () => {
  const [state, card] = await Promise.all([
    readFile('app/features/orders/detail/use-order-detail-state.ts', 'utf8'),
    readFile('app/features/orders/detail/components/OrderPaymentCard.tsx', 'utf8'),
  ]);

  assert.match(state, /const canConfirmStripePayment =/);
  assert.match(state, /latestPayment\?\.payment_method === 'STRIPE'/);
  assert.match(card, /canConfirmStripePayment \? \(/);
  assert.match(card, /Mark paid/);
  assert.match(card, /onClick=\{onOpenConfirmPayment\}/);
});
