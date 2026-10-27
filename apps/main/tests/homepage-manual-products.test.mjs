import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const readRepoFile = (...segments) => readFile(path.join(repoRoot, ...segments), 'utf8');

test('homepage uses an ordered manual selection and keeps an empty manual section empty', async () => {
  const [sectionHook, productApi, bestSection, latestSection, mostViewedSection] =
    await Promise.all([
      readRepoFile(
        'apps',
        'main',
        'app',
        'views',
        'home',
        'hooks',
        'useHomepageSectionProducts.ts',
      ),
      readRepoFile('apps', 'main', 'app', 'api', 'product.api.ts'),
      readRepoFile('apps', 'main', 'app', 'views', 'home', 'components', 'BestSellersSection.tsx'),
      readRepoFile(
        'apps',
        'main',
        'app',
        'views',
        'home',
        'components',
        'LatestProductsSection.tsx',
      ),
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
  assert.match(sectionHook, /enabled: !usesManualMode && !usesCategory/);
  assert.match(sectionHook, /enabled: hasManualProducts/);
  assert.match(sectionHook, /data: hasManualProducts \? manualProducts\.data : \[\]/);
  assert.match(productApi, /ids\.flatMap/);
  assert.match(bestSection, /useHomepageSectionProducts\(section/);
  assert.match(latestSection, /useHomepageSectionProducts\(section/);
  assert.match(mostViewedSection, /useHomepageSectionProducts\(section/);
});
