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

test('still removes Express Checkout after Stripe reports no available wallet', async () => {
  const paymentSection = await readFile(
    path.join(appDirectory, 'components', 'checkout', 'PaymentSection.tsx'),
    'utf8',
  );

  assert.match(
    paymentSection,
    /expressCheckoutEnabled && expressCheckoutAvailability !== 'unavailable'/,
  );
  assert.match(
    paymentSection,
    /setExpressCheckoutAvailability\(hasAvailableWallet \? 'available' : 'unavailable'\)/,
  );
});
