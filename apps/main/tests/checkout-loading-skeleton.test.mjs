import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const readAppFile = (...segments) =>
  readFile(path.resolve(testDirectory, '../app', ...segments), 'utf8');

test('checkout displays its step-two skeleton while cart data is loading', async () => {
  const [checkoutView, checkoutSkeleton, routeLoading] = await Promise.all([
    readAppFile('views', 'checkout', 'CheckOutView.tsx'),
    readAppFile('(shop)', 'checkout', 'components', 'CheckoutSkeleton.tsx'),
    readAppFile('(shop)', 'checkout', 'loading.tsx'),
  ]);

  assert.match(checkoutView, /import CheckoutSkeleton/);
  assert.match(
    checkoutView,
    /if \(!mounted \|\| isLoading \|\| \(items\.length === 0 && !isSuccess\)\)\s*\{\s*return <CheckoutSkeleton \/>/,
  );
  assert.match(checkoutSkeleton, /CheckoutSteps currentStep=\{2\}/);
  assert.match(checkoutSkeleton, /lg:grid-cols-12/);
  assert.match(checkoutSkeleton, /aria-busy="true"/);
  assert.match(routeLoading, /return <CheckoutSkeleton \/>/);
});
