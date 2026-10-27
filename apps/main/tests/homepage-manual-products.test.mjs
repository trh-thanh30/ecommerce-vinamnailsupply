import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const readRepoFile = (...segments) => readFile(path.join(repoRoot, ...segments), 'utf8');

test('homepage uses an ordered manual selection and falls back when it is empty', async () => {
  const [sectionHook, productApi, homePage, latestSection, mostViewedSection] = await Promise.all([
    readRepoFile('apps', 'main', 'app', 'views', 'home', 'hooks', 'useHomepageSectionProducts.ts'),
    readRepoFile('apps', 'main', 'app', 'api', 'product.api.ts'),
    readRepoFile('apps', 'main', 'app', 'views', 'home', 'HomePage.tsx'),
    readRepoFile('apps', 'main', 'app', 'views', 'home', 'components', 'LatestProductsSection.tsx'),
    readRepoFile(
      'apps',
      'main',
      'app',
      'views',
      'home',
      'components',
      'MostViewedProductsSection.tsx',
    ),
  ]);

  assert.match(sectionHook, /selected_product_ids\.slice\(0, section\.product_limit\)/);
  assert.match(sectionHook, /enabled: !usesManualProducts/);
  assert.match(sectionHook, /enabled: usesManualProducts/);
  assert.match(productApi, /ids\.flatMap/);
  assert.match(homePage, /useHomepageSectionProducts\([\s\S]*bestSellersSection/);
  assert.match(latestSection, /useHomepageSectionProducts\(section/);
  assert.match(mostViewedSection, /useHomepageSectionProducts\(section/);
});
