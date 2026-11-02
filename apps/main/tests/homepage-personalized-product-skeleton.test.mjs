import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { shouldHidePublicHomepageProducts } from '../app/views/home/utils/homepage-pricing.utils.ts';

const appDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../app');

test('homepage keeps section shells but hides public products while personalized prices load', async () => {
  const source = await readFile(path.join(appDirectory, 'views', 'home', 'HomePage.tsx'), 'utf8');

  assert.match(source, /useAuthStore/);
  assert.match(source, /hasClientMounted/);
  assert.match(source, /hasSession/);
  assert.match(source, /shouldHidePublicHomepageProducts/);
  assert.match(source, /homepageData\?\.product_sections\s*\?\?/);
  assert.match(source, /initialHomepageData\?\.product_sections\s*\?\?/);
  assert.match(source, /products=\{isProductSectionLoading \? undefined :/);
});

test('public homepage products stay hidden until session-aware pricing is safe to render', () => {
  const baseState = {
    hasClientMounted: true,
    hasSession: false,
    pricingTier: 'GUEST',
    hasHomepageData: true,
    isFetching: false,
  };

  assert.equal(shouldHidePublicHomepageProducts({ ...baseState, hasClientMounted: false }), true);
  assert.equal(shouldHidePublicHomepageProducts({ ...baseState, hasSession: true }), true);
  assert.equal(
    shouldHidePublicHomepageProducts({
      ...baseState,
      hasSession: true,
      pricingTier: 'WHOLESALE',
      hasHomepageData: false,
    }),
    true,
  );
  assert.equal(shouldHidePublicHomepageProducts(baseState), false);
  assert.equal(
    shouldHidePublicHomepageProducts({
      ...baseState,
      hasSession: true,
      pricingTier: 'WHOLESALE',
    }),
    false,
  );
});
