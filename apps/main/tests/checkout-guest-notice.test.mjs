import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('guest checkout notice is a dedicated accessible component', async () => {
  const [notice, checkout] = await Promise.all([
    readFile('app/components/checkout/CheckoutGuestNotice.tsx', 'utf8'),
    readFile('app/views/checkout/CheckoutFormContent.tsx', 'utf8'),
  ]);

  assert.match(notice, /aria-labelledby="checkout-guest-notice-title"/);
  assert.match(notice, /border-primary-100/);
  assert.match(notice, /shadow-primary-50/);
  assert.match(notice, /onClick=\{onSignIn\}/);
  assert.match(checkout, /import CheckoutGuestNotice/);
  assert.match(checkout, /<CheckoutGuestNotice onSignIn=\{\(\) => setShowAuthModal\(true\)\} \/>/);
  assert.doesNotMatch(checkout, /border-amber-200 bg-amber-50/);

  const noticeIndex = checkout.indexOf('<CheckoutGuestNotice');
  const couponIndex = checkout.indexOf('<CouponLoginToggles');
  assert.ok(noticeIndex > -1 && noticeIndex < couponIndex);
  assert.equal(checkout.match(/<CheckoutGuestNotice/g)?.length, 1);
});
