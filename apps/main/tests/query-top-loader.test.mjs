import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const mainRoot = path.join(repoRoot, 'apps', 'main');

const readMainFile = (...segments) => readFile(path.join(mainRoot, ...segments), 'utf8');

test('client-side product pagination drives NextTopLoader from query fetching state', async () => {
  const hook = await readMainFile('app', 'hooks', 'useTopLoaderOnFetch.ts');
  const productViews = await Promise.all(
    [
      ['app', 'views', 'product-category', 'CategoryView.tsx'],
      ['app', 'views', 'product-category', 'SubCategoryView.tsx'],
      ['app', 'views', 'brand', 'BrandListView.tsx'],
      ['app', 'views', 'brand', 'BrandView.tsx'],
      ['app', 'views', 'new-product', 'NewProductView.tsx'],
      ['app', 'views', 'search', 'SearchView.tsx'],
      ['app', 'views', 'sale', 'SaleProductView.tsx'],
    ].map((segments) => readMainFile(...segments)),
  );
  const profileOrders = await readMainFile('app', 'views', 'profile', 'ProfileOrderView.tsx');

  assert.match(hook, /useTopLoader/);
  assert.match(hook, /loader\.start\(\)/);
  assert.match(hook, /loader\.done\(\)/);

  for (const view of productViews) {
    assert.match(view, /useTopLoaderOnFetch\(isFetching\)/);
  }

  assert.match(profileOrders, /useTopLoaderOnFetch\(isFetchingNextPage\)/);
});
