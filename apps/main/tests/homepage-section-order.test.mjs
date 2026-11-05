import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const readRepoFile = (...segments) => readFile(path.join(repoRoot, ...segments), 'utf8');

test('homepage renders visible product sections by their configured position', async () => {
  const [homepageService, homePage, slot] = await Promise.all([
    readRepoFile(
      'apps',
      'api',
      'src',
      'module',
      'settings',
      'services',
      'storefront-homepage.service.ts',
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

  assert.match(homepageService, /sort\(\(left, right\) => left\.position - right\.position\)/);
  assert.match(homepageService, /section\.is_active/);
  assert.match(homePage, /visibleProductSections\[0\]/);
  assert.match(homePage, /visibleProductSections\.slice\(2\)/);
  assert.match(slot, /section\.fallback_strategy === 'MOST_VIEWED'/);
  assert.match(slot, /<BestSellersSection[\s\S]*?section=\{section\}/);
  assert.match(slot, /<CustomProductsSection[\s\S]*?section=\{section\}/);
});
