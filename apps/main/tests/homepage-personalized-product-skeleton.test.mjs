import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { shouldHidePublicHomepageProductPrices } from '../app/views/home/utils/homepage-pricing.utils.ts';

const appDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../app');

test('homepage keeps product cards visible but masks prices until personalized pricing is ready', async () => {
  const source = await readFile(path.join(appDirectory, 'views', 'home', 'HomePage.tsx'), 'utf8');

  assert.match(source, /useAuthStore/);
  assert.match(source, /hasClientMounted/);
  assert.match(source, /hasSession/);
  assert.match(source, /shouldHidePublicHomepageProductPrices/);
  assert.match(source, /homepageData\?\.product_sections\s*\?\?/);
  assert.match(source, /initialHomepageData\?\.product_sections\s*\?\?/);
  assert.doesNotMatch(source, /products=\{isProductSectionLoading \? undefined :/);
  assert.match(source, /products=\{visibleProductSections\[0\]\.products\}/);
  assert.match(source, /isPriceLoading=\{isProductPriceLoading\}/);
});

test('only homepage prices stay hidden until session-aware pricing is safe to render', () => {
  const baseState = {
    hasClientMounted: true,
    hasSession: false,
    pricingTier: 'GUEST',
    hasHomepageData: true,
  };

  assert.equal(
    shouldHidePublicHomepageProductPrices({ ...baseState, hasClientMounted: false }),
    true,
  );
  assert.equal(shouldHidePublicHomepageProductPrices({ ...baseState, hasSession: true }), true);
  assert.equal(
    shouldHidePublicHomepageProductPrices({
      ...baseState,
      hasSession: true,
      pricingTier: 'WHOLESALE',
      hasHomepageData: false,
    }),
    true,
  );
  assert.equal(shouldHidePublicHomepageProductPrices(baseState), false);
  assert.equal(
    shouldHidePublicHomepageProductPrices({
      ...baseState,
      hasSession: true,
      pricingTier: 'WHOLESALE',
    }),
    false,
  );
});
