import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const readRepoFile = (...segments) => readFile(path.join(repoRoot, ...segments), 'utf8');

test('homepage loads, sorts, and links automatic category products', async () => {
  const [hook, links, productQuery, homePage] = await Promise.all([
    readRepoFile('apps', 'main', 'app', 'views', 'home', 'hooks', 'useHomepageSectionProducts.ts'),
    readRepoFile('apps', 'main', 'app', 'views', 'home', 'utils', 'homepage-section-link.utils.ts'),
    readRepoFile('apps', 'api', 'src', 'module', 'product', 'use-cases', 'product-list-query.ts'),
    readRepoFile('apps', 'main', 'app', 'views', 'home', 'HomePage.tsx'),
  ]);

  assert.match(hook, /section\.selection_mode === 'CATEGORY'/);
  assert.match(hook, /category_id: section\.category_id/);
  assert.match(hook, /include_descendants: section\.include_descendants/);
  assert.match(hook, /BEST_SELLERS: 'sold_count'/);
  assert.match(productQuery, /include_descendants !== false/);
  assert.match(links, /section\.category\.parent_slug/);
  assert.match(links, /section\.category\.is_active && !section\.category\.is_deleted/);
  assert.match(homePage, /isHomepageSectionAvailable/);
});
