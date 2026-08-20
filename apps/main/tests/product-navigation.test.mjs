import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const appDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../app');

const readAppFile = (...segments) => readFile(path.join(appDirectory, ...segments), 'utf8');

test('product route has a server-compatible loading boundary', async () => {
  const [loadingRoute, skeleton] = await Promise.all([
    readAppFile('(shop)', 'product', '[slug]', 'loading.tsx'),
    readAppFile('views', 'product', 'components', 'ProductDetailSkeleton.tsx'),
  ]);

  assert.match(loadingRoute, /<ProductDetailSkeleton\s*\/>/);
  assert.doesNotMatch(skeleton, /['"]use client['"]/);
});

test('product links expose pending feedback and prefetch only on intent', async () => {
  const productLink = await readAppFile('components', 'products', 'ProductLink.tsx');

  assert.match(productLink, /useLinkStatus\(\)/);
  assert.match(productLink, /Loading product details/);
  assert.match(productLink, /prefetch=\{false\}/);
  assert.match(productLink, /router\.prefetch\(href\)/);

  for (const intentHandler of ['onFocus', 'onMouseEnter', 'onTouchStart']) {
    assert.match(productLink, new RegExp(`${intentHandler}=\\{`));
  }
});

test('heavy below-fold product sections are loaded near the viewport', async () => {
  const [detailView, deferredSections] = await Promise.all([
    readAppFile('views', 'product', 'ProductDetailView.tsx'),
    readAppFile('views', 'product', 'components', 'DeferredProductSections.tsx'),
  ]);

  assert.doesNotMatch(detailView, /import ReviewList from/);
  assert.doesNotMatch(detailView, /import RelatedProducts from/);
  assert.match(detailView, /<DeferredReviewList product=\{product\}\s*\/>/);
  assert.match(detailView, /<DeferredRelatedProducts productId=\{product\.id\}\s*\/>/);
  assert.match(
    deferredSections,
    /function DeferredRelatedProducts\(\{ productId \}: \{ productId: string \}\)/,
  );
  assert.match(deferredSections, /<RelatedProducts productId=\{productId\}\s*\/>/);
  assert.match(deferredSections, /dynamic\(\(\) => import\(/);
  assert.match(deferredSections, /IntersectionObserver/);
  assert.match(deferredSections, /rootMargin = ['"]600px['"]/);
});
