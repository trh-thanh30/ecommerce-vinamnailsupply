import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const appDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../app');
const readAppFile = (...segments) => readFile(path.join(appDirectory, ...segments), 'utf8');

const feedViews = [
  ['search', 'SearchView.tsx'],
  ['sale', 'SaleProductView.tsx'],
  ['new-product', 'NewProductView.tsx'],
];

for (const [directory, filename] of feedViews) {
  test(`${directory} view uses cursor pagination with session restoration`, async () => {
    const view = await readAppFile('views', directory, filename);

    assert.match(view, /useInfiniteProducts/);
    assert.match(view, /useProductFeedHydration/);
    assert.match(view, /useProductFeedRestoration/);
    assert.match(view, /fetchNextPage/);
    assert.match(view, /pages\.flatMap/);
    assert.match(view, /isRestoringFeed/);
    assert.match(view, /isRestoringFeed\s*\?/);
    assert.doesNotMatch(view, /visibleCount/);
    assert.doesNotMatch(view, /useProducts\s*\(/);
  });
}

test('load more button supports a contextual idle label', async () => {
  const component = await readAppFile('components', 'ui', 'LoadMoreSection.tsx');

  assert.match(component, /idleLabel\?:\s*string/);
  assert.match(component, /idleLabel\s*=\s*['"]Load More['"]/);
  assert.match(component, /<span>\{idleLabel\}<\/span>/);
});
