import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { getUniqueProductMetadataLabels } from '../app/utils/product-metadata.ts';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));

test('product details delegate metadata rendering to a dedicated component', async () => {
  const [productInfo, metadataChips] = await Promise.all([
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
  ]);

  assert.match(productInfo, /<ProductMetadataChips product=\{product\} \/>/);
  assert.match(metadataChips, /getUniqueProductMetadataLabels\(product\)/);
  assert.match(metadataChips, /#\{label\}/);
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
