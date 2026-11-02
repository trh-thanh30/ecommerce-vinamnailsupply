import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  getUniqueProductMetadataItems,
  getUniqueProductMetadataLabels,
} from '../app/utils/product-metadata.ts';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));

test('product details delegate metadata rendering to a dedicated component', async () => {
  const [productInfo, metadataChips, searchView] = await Promise.all([
    readFile(
      path.resolve(testDirectory, '../app/(shop)/product-category/components/ProductInfo.tsx'),
      'utf8',
    ),
    readFile(
      path.resolve(
        testDirectory,
        '../app/(shop)/product-category/components/ProductMetadataChips.tsx',
      ),
      'utf8',
    ),
    readFile(path.resolve(testDirectory, '../app/views/search/SearchView.tsx'), 'utf8'),
  ]);

  assert.match(productInfo, /<ProductMetadataChips product=\{product\} \/>/);
  assert.match(metadataChips, /getUniqueProductMetadataItems\(product\)/);
  assert.match(metadataChips, /href=\{href\}/);
  assert.match(metadataChips, /#\{label\}/);
  assert.match(searchView, /router\.back\(\)/);
  assert.match(searchView, /router\.push\('\/product-category'\)/);
  assert.doesNotMatch(searchView, /line-clamp-2 break-all text-3xl/);
});

test('metadata items link each source to its exact search filter', () => {
  const items = getUniqueProductMetadataItems({
    tags: [{ name: 'DND Duo' }],
    category_name: 'Gel Polish',
    brand_name: 'Moonshine',
  });

  assert.deepEqual(items, [
    {
      label: 'DND Duo',
      kind: 'tag',
      href: '/search?tag=DND+Duo',
    },
    {
      label: 'Gel Polish',
      kind: 'category',
      href: '/search?category=Gel+Polish',
    },
    {
      label: 'Moonshine',
      kind: 'brand',
      href: '/search?brand=Moonshine',
    },
  ]);
});

test('metadata labels keep tag-category-brand order and remove equivalent duplicates', () => {
  const labels = getUniqueProductMetadataLabels({
    tags: [{ name: 'DND Duo' }, { name: ' Gel Polish ' }, { name: 'dnd   duo' }],
    category_name: 'gel polish',
    brand_name: ' DND DUO ',
  });

  assert.deepEqual(labels, ['DND Duo', 'Gel Polish']);
});

test('metadata labels ignore nullable and empty API values', () => {
  const labels = getUniqueProductMetadataLabels({
    tags: [{ name: null }, { name: '  ' }, { name: 'Moonshine' }],
    category_name: null,
    brand_name: undefined,
  });

  assert.deepEqual(labels, ['Moonshine']);
});
