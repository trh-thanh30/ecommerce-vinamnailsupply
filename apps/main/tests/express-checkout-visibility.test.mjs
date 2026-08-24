import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const appDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../app');

test('does not hide Express Checkout while Stripe is loading its wallet buttons', async () => {
  const paymentSection = await readFile(
    path.join(appDirectory, 'components', 'checkout', 'PaymentSection.tsx'),
    'utf8',
  );

  assert.match(paymentSection, /aria-busy=\{expressCheckoutAvailability === 'loading'\}/);
  assert.doesNotMatch(
    paymentSection,
    /aria-hidden=\{expressCheckoutAvailability !== 'available'\}/,
  );
  assert.doesNotMatch(paymentSection, /invisible opacity-0/);
});

test('keeps Express Checkout mounted so Stripe can update wallet availability', async () => {
  const paymentSection = await readFile(
    path.join(appDirectory, 'components', 'checkout', 'PaymentSection.tsx'),
    'utf8',
  );

  assert.match(paymentSection, /expressCheckoutEnabled && \(/);
  assert.match(paymentSection, /onAvailablePaymentMethodsChange=\{\(\{ paymentMethods \}\)/);
  assert.match(
    paymentSection,
    /setExpressCheckoutAvailability\(hasAvailableWallet \? 'available' : 'unavailable'\)/,
  );
  assert.doesNotMatch(
    paymentSection,
    /expressCheckoutEnabled && expressCheckoutAvailability !== 'unavailable'/,
  );
});

test('mounts Express Checkout before the address preview amount update completes', async () => {
  const checkoutForm = await readFile(
    path.join(appDirectory, 'views', 'checkout', 'CheckoutFormContent.tsx'),
    'utf8',
  );

  assert.match(checkoutForm, /expressCheckoutEnabled=\{stripeAmountInMinorUnits > 0\}/);
  assert.doesNotMatch(checkoutForm, /isExpressCheckoutAmountReady/);
});
