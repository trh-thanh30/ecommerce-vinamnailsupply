import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const appDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../app');
const readAppFile = (...segments) => readFile(path.join(appDirectory, ...segments), 'utf8');

test('personalized product caches are scoped by the current customer tier', async () => {
  const [productHook, homepageHook] = await Promise.all([
    readAppFile('hooks', 'useProduct.ts'),
    readAppFile('hooks', 'useStorefrontHomepage.ts'),
  ]);

  assert.match(productHook, /useAuthStore/);
  assert.match(productHook, /customer_tier\s*\?\?\s*['"]GUEST['"]/);
  assert.match(productHook, /queryKey:\s*\['products', params, pricingTier\]/);
  assert.match(productHook, /queryKey:\s*\['products', 'feed', params, pricingTier\]/);
  assert.match(
    productHook,
    /queryKey:\s*\['product', slug, options\?\.includeDiscount, pricingTier\]/,
  );
  assert.match(productHook, /queryKey:\s*\['products', 'related', productId, limit, pricingTier\]/);

  assert.match(homepageHook, /useAuthStore/);
  assert.match(homepageHook, /\.\.\.STOREFRONT_HOMEPAGE_QUERY_KEY, pricingTier/);
  assert.match(homepageHook, /pricingTier === ['"]GUEST['"] \? initialData : undefined/);
  assert.match(homepageHook, /pricingTier !== ['"]GUEST['"]/);
});
