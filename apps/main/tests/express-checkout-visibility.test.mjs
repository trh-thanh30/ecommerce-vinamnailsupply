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

test('leaves payment method selection to the PaymentIntent configuration', async () => {
  const checkoutView = await readFile(
    path.join(appDirectory, 'views', 'checkout', 'CheckOutView.tsx'),
    'utf8',
  );

  assert.doesNotMatch(checkoutView, /paymentMethodTypes:\s*\['card'\]/);
});

test('renders Apple Pay and Google Pay only through Express Checkout', async () => {
  const paymentSection = await readFile(
    path.join(appDirectory, 'components', 'checkout', 'PaymentSection.tsx'),
    'utf8',
  );

  assert.match(paymentSection, /applePay:\s*'always'/);
  assert.match(paymentSection, /googlePay:\s*'always'/);
  assert.match(
    paymentSection,
    /paymentMethodOrder:[\s\S]*wallets:\s*\{\s*applePay:\s*'always',\s*googlePay:\s*'always'[\s\S]*paymentMethods:/,
  );
  assert.match(
    paymentSection,
    /buttonTheme:\s*\{\s*applePay:\s*'white-outline',\s*googlePay:\s*'white'/s,
  );
  assert.match(paymentSection, /wallets:\s*\{\s*applePay:\s*'never',\s*googlePay:\s*'never'/s);
});

test('uses a valid single-row Express Checkout layout', async () => {
  const paymentSection = await readFile(
    path.join(appDirectory, 'components', 'checkout', 'PaymentSection.tsx'),
    'utf8',
  );

  assert.match(
    paymentSection,
    /layout:\s*\{\s*maxColumns:\s*2,\s*maxRows:\s*1,\s*overflow:\s*'auto'/s,
  );
  assert.doesNotMatch(
    paymentSection,
    /layout:\s*\{[^}]*maxRows:\s*[1-9]\d*,[^}]*overflow:\s*'never'/s,
  );
});

test('does not ship temporary Stripe wallet diagnostics', async () => {
  const paymentSection = await readFile(
    path.join(appDirectory, 'components', 'checkout', 'PaymentSection.tsx'),
    'utf8',
  );

  assert.match(paymentSection, /onReady=\{\(\{ availablePaymentMethods \}\)/);
  assert.doesNotMatch(paymentSection, /stripe-debug/);
  assert.doesNotMatch(paymentSection, /stripe-wallet-diagnostics/);
  assert.doesNotMatch(paymentSection, /Stripe wallet diagnostics/);
  assert.doesNotMatch(paymentSection, /navigator\.userAgent/);
});

test('waits for the cart query before redirecting a refreshed checkout page', async () => {
  const checkoutView = await readFile(
    path.join(appDirectory, 'views', 'checkout', 'CheckOutView.tsx'),
    'utf8',
  );

  assert.match(checkoutView, /const \{ items, getSelectedTotalPrice, isLoading \} = useCart\(\)/);
  assert.match(checkoutView, /mounted && !isLoading && !isSuccess && items\.length === 0/);
  assert.match(checkoutView, /!mounted \|\| isLoading \|\| \(items\.length === 0 && !isSuccess\)/);
});
