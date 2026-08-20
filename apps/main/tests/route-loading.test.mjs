import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const appDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../app');
const readAppFile = (...segments) => readFile(path.join(appDirectory, ...segments), 'utf8');

test('brand and nested category routes use the listing skeleton boundary', async () => {
  const [brandLoading, categoryLoading, skeleton] = await Promise.all([
    readAppFile('(shop)', 'brand', '[slug]', 'loading.tsx'),
    readAppFile('(shop)', 'product-category', '[slug]', 'loading.tsx'),
    readAppFile('components', 'products', 'ProductListingPageSkeleton.tsx'),
  ]);

  assert.match(brandLoading, /<ProductListingPageSkeleton\s*\/>/);
  assert.match(categoryLoading, /<ProductListingPageSkeleton showSidebar\s*\/>/);
  assert.doesNotMatch(skeleton, /['"]use client['"]/);
  assert.doesNotMatch(skeleton, /<main/);
});

test('client-fetched listing views preserve skeleton feedback', async () => {
  const views = await Promise.all([
    readAppFile('views', 'brand', 'BrandView.tsx'),
    readAppFile('views', 'product-category', 'CategoryView.tsx'),
    readAppFile('views', 'product-category', 'SubCategoryView.tsx'),
  ]);

  for (const view of views) {
    assert.match(view, /return <ProductListingPageSkeleton/);
    assert.doesNotMatch(view, /return <div className="min-h-screen bg-white"\s*\/>/);
  }
});
