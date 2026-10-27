import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const readRepoFile = (...segments) => readFile(path.join(repoRoot, ...segments), 'utf8');

test('homepage uses an ordered manual selection and keeps an empty manual section empty', async () => {
  const [homepageProducts, homePage, slot] = await Promise.all([
    readRepoFile(
      'apps',
      'api',
      'src',
      'module',
      'product',
      'use-cases',
      'list-homepage-section-products.use-case.ts',
    ),
    readRepoFile('apps', 'main', 'app', 'views', 'home', 'HomePage.tsx'),
    readRepoFile(
      'apps',
      'main',
      'app',
      'views',
      'home',
      'components',
      'HomepageProductSectionSlot.tsx',
    ),
  ]);

  assert.match(homepageProducts, /selected_product_ids\.slice/);
  assert.match(homepageProducts, /selection_mode === 'MANUAL' && productIds\.length === 0/);
  assert.match(homepageProducts, /return productIds\.flatMap/);
  assert.match(homePage, /productsBySectionId/);
  assert.match(slot, /products=\{products\}/);
});
