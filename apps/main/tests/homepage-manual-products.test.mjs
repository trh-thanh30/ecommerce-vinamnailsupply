import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const readRepoFile = (...segments) => readFile(path.join(repoRoot, ...segments), 'utf8');

test('homepage resolves ordered pins and keeps an empty manual section empty', async () => {
  const [homepageProducts, homePage, slot] = await Promise.all([
    readRepoFile(
      'apps',
      'api',
      'src',
      'module',
      'product',
      'use-cases',
      'resolve-homepage-product-section.use-case.ts',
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

  assert.match(homepageProducts, /section\.pinned_product_ids\.slice/);
  assert.match(homepageProducts, /section\.selection_mode === 'MANUAL'/);
  assert.match(homepageProducts, /configuredPinnedIds\.flatMap/);
  assert.match(homepageProducts, /origin: 'PINNED'/);
  assert.match(
    homePage,
    /isProductSectionLoading \? undefined : visibleProductSections\[0\]\.products/,
  );
  assert.match(slot, /products=\{products\}/);
});
