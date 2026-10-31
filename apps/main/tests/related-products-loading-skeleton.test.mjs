import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const appDirectory = path.resolve(testDirectory, '..');

const readAppFile = (...segments) => readFile(path.join(appDirectory, ...segments), 'utf8');

test('related products uses the same card skeleton while code and products load', async () => {
  const [relatedProducts, relatedSkeleton, deferredSections] = await Promise.all([
    readAppFile('app', '(shop)', 'product-category', 'components', 'RelatedProducts.tsx'),
    readAppFile('app', 'components', 'products', 'RelatedProductsSkeleton.tsx'),
    readAppFile('app', 'views', 'product', 'components', 'DeferredProductSections.tsx'),
  ]);

  assert.match(relatedProducts, /<RelatedProductsSkeleton\s*\/?>/);
  assert.match(deferredSections, /<RelatedProductsSkeleton\s*\/?>/);
  assert.doesNotMatch(relatedProducts, /animate-spin/);
  assert.match(relatedSkeleton, /bg-zinc-100/);
  assert.doesNotMatch(relatedSkeleton, /bg-primary-/);
});

test('deferred review content uses a skeleton instead of a spinner', async () => {
  const deferredSections = await readAppFile(
    'app',
    'views',
    'product',
    'components',
    'DeferredProductSections.tsx',
  );

  assert.match(deferredSections, /<ReviewListSkeleton\s*\/?>/);
  assert.doesNotMatch(deferredSections, /animate-spin/);
});
