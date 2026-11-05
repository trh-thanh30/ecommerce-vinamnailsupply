import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const readRepoFile = (...segments) => readFile(path.join(repoRoot, ...segments), 'utf8');

test('storefront renders active custom homepage sections', async () => {
  const [homePage, sectionSlot, customSection] = await Promise.all([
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
    readRepoFile('apps', 'main', 'app', 'views', 'home', 'components', 'CustomProductsSection.tsx'),
  ]);

  assert.match(
    homePage,
    /homepageData\?\.product_sections \?\? initialHomepageData\?\.product_sections \?\? \[\]/,
  );
  assert.match(sectionSlot, /<CustomProductsSection[\s\S]*?section=\{section\}/);
  assert.match(customSection, /products\?: Product\[\]/);
  assert.match(customSection, /ProductCard[\s\S]*?products=\{products\}/);
  assert.match(customSection, /resolveHomepageSectionActionHref/);
  assert.match(customSection, /section\.title/);
});
