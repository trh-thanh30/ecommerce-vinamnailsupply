import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readAppFile = (...segments) => readFile(path.join(appRoot, 'app', ...segments), 'utf8');

test('homepage renders its first product section eagerly', async () => {
  const homePage = await readAppFile('views', 'home', 'HomePage.tsx');

  assert.match(
    homePage,
    /visibleProductSections\[0\][\s\S]*?<HomepageProductSectionSlot[\s\S]*?defer=\{false\}/,
  );
});

test('deferred product sections show card skeletons instead of blank placeholders', async () => {
  const slot = await readAppFile('views', 'home', 'components', 'HomepageProductSectionSlot.tsx');

  assert.doesNotMatch(slot, /min-h-130/);
  assert.match(slot, /fallback=\{loadingContent\}/);
  assert.match(slot, /<MostViewedProductsSection section=\{section\} isLoading \/>/);
});

test('deferred homepage sections preload early with a Safari-safe viewport fallback', async () => {
  const deferredSection = await readAppFile(
    'views',
    'home',
    'components',
    'DeferredHomeSection.tsx',
  );

  assert.match(deferredSection, /PRELOAD_DISTANCE_PX = 1000/);
  assert.match(deferredSection, /getBoundingClientRect\(\)/);
  assert.match(deferredSection, /addEventListener\('scroll'/);
  assert.match(deferredSection, /setTimeout\(revealSectionIfNearViewport, 750\)/);
});
