import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('checkout uses one parent gap for consistent section spacing', async () => {
  const [checkout, coupon, shipping] = await Promise.all([
    readFile('app/views/checkout/CheckoutFormContent.tsx', 'utf8'),
    readFile('app/components/checkout/CouponLoginToggles.tsx', 'utf8'),
    readFile('app/components/checkout/ShippingOptions.tsx', 'utf8'),
  ]);

  assert.match(checkout, /className="flex flex-col gap-\d+"/);
  assert.doesNotMatch(checkout, /className="space-y-2 mb-2"/);
  assert.doesNotMatch(checkout, /hidden lg:flex lg:mt-6/);
  assert.doesNotMatch(coupon, /className="space-y-2 mb-2"/);
  assert.match(coupon, /<div className="shadow-sm shadow-primary-50">/);
  assert.doesNotMatch(shipping, /duration-700 pt-4/);
});
