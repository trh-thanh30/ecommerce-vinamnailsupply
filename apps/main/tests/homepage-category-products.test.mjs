import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const readRepoFile = (...segments) => readFile(path.join(repoRoot, ...segments), 'utf8');

test('homepage loads, sorts, and links automatic category products', async () => {
  const [homepageProducts, homepageService, links, homePage] = await Promise.all([
    readRepoFile(
      'apps',
      'api',
      'src',
      'module',
      'product',
      'use-cases',
      'resolve-homepage-product-section.use-case.ts',
    ),
    readRepoFile(
      'apps',
      'api',
      'src',
      'module',
      'settings',
      'services',
      'storefront-homepage.service.ts',
    ),
    readRepoFile('apps', 'main', 'app', 'views', 'home', 'utils', 'homepage-section-link.utils.ts'),
    readRepoFile('apps', 'main', 'app', 'views', 'home', 'HomePage.tsx'),
  ]);

  assert.match(homepageProducts, /section\.selection_mode === 'CATEGORY'/);
  assert.match(homepageProducts, /section\.category_id/);
  assert.match(homepageProducts, /section\.include_descendants/);
  assert.match(homepageProducts, /strategy === 'BEST_SELLERS'/);
  assert.match(links, /section\.category\.parent_slug/);
  assert.match(links, /section\.category\.is_active && !section\.category\.is_deleted/);
  assert.match(homepageService, /section\.category\?\.is_active !== false/);
  assert.match(homepageService, /section\.category\?\.is_deleted !== true/);
  assert.match(
    homePage,
    /homepageData\?\.product_sections \?\? initialHomepageData\?\.product_sections \?\? \[\]/,
  );
});
