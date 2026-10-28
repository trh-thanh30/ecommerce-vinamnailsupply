import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const readRepoFile = (...segments) => readFile(path.join(repoRoot, ...segments), 'utf8');

test('admin previews homepage cards and pins products from an infinite card picker', async () => {
  const [picker, preview, productCard, productHooks, editor, settingsView, settingsApi, schema] =
    await Promise.all([
      readRepoFile(
        'apps',
        'admin',
        'app',
        'views',
        'settings',
        'components',
        'HomepageSectionProductPicker.tsx',
      ),
      readRepoFile(
        'apps',
        'admin',
        'app',
        'views',
        'settings',
        'components',
        'HomepageSectionProductPreview.tsx',
      ),
      readRepoFile(
        'apps',
        'admin',
        'app',
        'views',
        'settings',
        'components',
        'HomepageSectionProductCard.tsx',
      ),
      readRepoFile('apps', 'admin', 'app', 'features', 'products', 'hooks', 'use-products.ts'),
      readRepoFile(
        'apps',
        'admin',
        'app',
        'views',
        'settings',
        'components',
        'HomepageProductSectionEditor.tsx',
      ),
      readRepoFile('apps', 'admin', 'app', 'views', 'settings', 'HomepageSectionsSettingsView.tsx'),
      readRepoFile('apps', 'admin', 'app', 'features', 'settings', 'api', 'settings.api.ts'),
      readRepoFile('apps', 'admin', 'app', 'schema', 'settings.schema.ts'),
    ]);

  assert.match(picker, /useInfiniteProducts/);
  assert.match(picker, /useProductsByIds/);
  assert.match(picker, /trackedProductIds/);
  assert.match(picker, /q: debouncedSearch \|\| undefined/);
  assert.match(picker, /limit: 24/);
  assert.match(picker, /IntersectionObserver/);
  assert.match(picker, /fetchNextPage/);
  assert.match(picker, /max-h-\[92vh\]/);
  assert.match(picker, /overflow-y-auto/);
  assert.match(picker, /rootMargin:/);
  assert.match(picker, /Done selecting/);
  assert.match(productHooks, /useInfiniteQuery/);
  assert.match(productHooks, /getNextPageParam/);
  assert.match(productCard, /product\.sku/);
  assert.match(productCard, /product\.quantity/);
  assert.match(productCard, /Add product/);
  assert.match(productCard, /Exclude product/);
  assert.match(productCard, /Check/);
  assert.match(productCard, /Excluded/);
  assert.match(picker, /excluded=\{excluded\}/);
  assert.match(picker, /manual selected/);
  assert.match(picker, /excluded/);
  assert.match(productCard, /Pending removal/);
  assert.match(productCard, /Pending exclusion/);
  assert.match(preview, /persistedPinnedProductIds/);
  assert.match(preview, /pendingRemovalIds/);
  assert.match(preview, /pendingExclusionIds/);
  assert.match(picker, /xl:grid-cols-5/);
  assert.match(preview, /usePreviewHomepageProductSection/);
  assert.match(preview, /Source:/);
  assert.match(preview, /Order:/);
  assert.match(preview, /Add manual products/);
  assert.match(preview, /excludedProductIds/);
  assert.match(preview, /Clear exclusions/);
  assert.match(preview, /origin === 'PINNED'/);
  assert.match(preview, /fallbackStrategy/);
  assert.match(preview, /categorySort/);
  assert.match(preview, /2xl:grid-cols-5/);
  assert.match(preview, /className="w-full overflow-hidden/);
  assert.match(editor, /pinned_product_ids/);
  assert.match(editor, /excluded_product_ids/);
  assert.match(picker, /Add & replace/);
  assert.match(picker, /Pin product/);
  assert.match(picker, /Replace a product in this section\?/);
  assert.match(picker, /This section already contains/);
  assert.match(picker, /replaced product will remain in your catalog/);
  assert.match(editor, /HomepageSectionProductPreview/);
  assert.match(settingsView, /saveStorefrontHomepage\.mutateAsync/);
  assert.match(settingsApi, /settings\/storefront\/homepage/);
  assert.match(settingsApi, /homepage-sections\/preview/);
  assert.match(schema, /pinned_product_ids: z\.array\(z\.string\(\)\.uuid\(\)\)\.max\(60\)/);
});
