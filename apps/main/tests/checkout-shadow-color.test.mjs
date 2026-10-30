import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('checkout shadows consistently use the primary-50 color', async () => {
  const sources = await Promise.all(
    [
      'app/(shop)/checkout/components/CheckoutSteps.tsx',
      'app/components/checkout/BillingForm.tsx',
      'app/components/checkout/CouponLoginToggles.tsx',
      'app/components/checkout/ToggleCard.tsx',
      'app/components/checkout/SelectAddressDialog.tsx',
      'app/views/checkout/CheckoutFormContent.tsx',
    ].map((file) => readFile(file, 'utf8')),
  );
  const checkoutSource = sources.join('\n');

  assert.match(checkoutSource, /shadow-primary-50/);
  assert.doesNotMatch(checkoutSource, /shadow-primary-(?:400|500)/);
  assert.doesNotMatch(checkoutSource, /shadow-\[[^\]]*rgba/);
  assert.match(checkoutSource, /border border-primary-100 bg-white/);
  assert.match(checkoutSource, /border-primary-100 hover:border-primary-400/);
});
