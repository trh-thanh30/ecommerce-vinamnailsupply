import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const appDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../app');
const readAppFile = (...segments) => readFile(path.join(appDirectory, ...segments), 'utf8');

test('admin uses the design-system Next.js route top loader', async () => {
  const layout = await readAppFile('layout.tsx');

  assert.match(layout, /import NextTopLoader from 'nextjs-toploader'/);
  assert.match(layout, /<NextTopLoader/);
  assert.match(layout, /color="var\(--foreground\)"/);
  assert.match(layout, /showSpinner=\{false\}/);
});

test('dashboard route loading preserves the dashboard shell', async () => {
  const loadingRoute = await readAppFile('(dashboard)', 'loading.tsx');

  assert.match(loadingRoute, /<DashboardRouteSkeleton\s*\/>/);
  assert.doesNotMatch(loadingRoute, /Loader2|h-screen/);
});

test('client-fetched admin edit forms use layout-faithful skeletons', async () => {
  const [brandForm, customerEditPage, formSkeleton] = await Promise.all([
    readAppFile('views', 'brands', 'BrandFormView.tsx'),
    readAppFile('(dashboard)', 'customers', 'edit', '[id]', 'page.tsx'),
    readAppFile('components', 'loading', 'AdminFormPageSkeleton.tsx'),
  ]);

  assert.match(brandForm, /if \(isEdit && isFetching\)[\s\S]*return <AdminFormPageSkeleton\s*\/>/);
  assert.match(
    customerEditPage,
    /if \(isLoading\)[\s\S]*return <AdminFormPageSkeleton compact\s*\/>/,
  );
  assert.doesNotMatch(customerEditPage, /Loader2/);
  assert.match(formSkeleton, /aria-label="Loading form details"/);
});
