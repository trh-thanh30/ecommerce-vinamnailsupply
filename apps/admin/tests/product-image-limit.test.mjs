import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const readRepoFile = (...segments) => readFile(path.join(repoRoot, ...segments), 'utf8');

test('product image limit is consistently enforced as 20 by admin and API', async () => {
  const [constants, controller, productBusinessRules, productForm] = await Promise.all([
    readRepoFile('packages', 'shared', 'src', 'constants', 'product.ts'),
    readRepoFile('apps', 'api', 'src', 'module', 'product', 'product.controller.ts'),
    readRepoFile(
      'apps',
      'api',
      'src',
      'module',
      'product',
      'use-cases',
      'product-business-rules.ts',
    ),
    readRepoFile('apps', 'admin', 'app', 'views', 'products', 'ProductFormView.tsx'),
  ]);

  assert.match(constants, /MAX_PRODUCT_IMAGES = 20/);
  assert.equal(controller.match(/maxCount: MAX_PRODUCT_IMAGES/g)?.length, 2);
  assert.match(controller, /from '@repo\/shared\/core'/);
  assert.match(productBusinessRules, /from '@repo\/shared\/core'/);
  assert.doesNotMatch(controller, /from '@repo\/shared'/);
  assert.doesNotMatch(productBusinessRules, /from '@repo\/shared'/);
  assert.match(productForm, /previewImages\.length >= MAX_PRODUCT_IMAGES/);
  assert.match(productForm, /Up to \{MAX_PRODUCT_IMAGES\} images/);
});
