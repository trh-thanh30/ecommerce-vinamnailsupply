import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const readRepoFile = (path) => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('product images use blur placeholders and reveal transitions', async () => {
  const [fallbackImage, productCard, productGallery, sharedProduct] = await Promise.all([
    readRepoFile('app/components/ui/FallbackImage.tsx'),
    readRepoFile('app/components/products/ProductCard.tsx'),
    readRepoFile('app/(shop)/product-category/components/ProductGallery.tsx'),
    readFile(new URL('../../../packages/shared/src/types/product.ts', import.meta.url), 'utf8'),
  ]);

  assert.match(fallbackImage, /placeholder=\{isFallback \? 'empty' : 'blur'\}/);
  assert.match(fallbackImage, /blur-md/);
  assert.match(fallbackImage, /blur-0/);
  assert.match(fallbackImage, /useRef\(resolvedSrc\)/);
  assert.match(fallbackImage, /previousResolvedSrc\.current === resolvedSrc/);
  assert.match(productCard, /product\.image_placeholders\?\.\[img\]/);
  assert.match(productGallery, /imagePlaceholders\?\.\[img\]/);
  assert.match(sharedProduct, /image_placeholders\?: Record<string, string>/);
});
