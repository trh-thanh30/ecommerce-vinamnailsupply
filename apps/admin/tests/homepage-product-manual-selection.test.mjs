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
        'HomepageProductSectionsSection.tsx',
      ),
      readRepoFile('apps', 'admin', 'app', 'views', 'settings', 'StorefrontSettingsView.tsx'),
      readRepoFile('apps', 'admin', 'app', 'features', 'settings', 'api', 'settings.api.ts'),
      readRepoFile('apps', 'admin', 'app', 'schema', 'settings.schema.ts'),
    ]);

  assert.match(picker, /useInfiniteProducts/);
  assert.match(picker, /q: debouncedSearch \|\| undefined/);
  assert.match(picker, /limit: 24/);
  assert.match(picker, /IntersectionObserver/);
  assert.match(picker, /fetchNextPage/);
  assert.match(picker, /max-h-\[92vh\]/);
  assert.match(picker, /overflow-y-auto/);
  assert.match(picker, /\{ root, rootMargin:/);
  assert.match(picker, /Done selecting/);
  assert.match(productHooks, /useInfiniteQuery/);
  assert.match(productHooks, /getNextPageParam/);
  assert.match(productCard, /product\.sku/);
  assert.match(productCard, /product\.quantity/);
  assert.match(productCard, /originLabel/);
  assert.match(productCard, /Add product/);
  assert.match(preview, /usePreviewHomepageProductSection/);
  assert.match(preview, /Manual products appear first/);
  assert.match(preview, /Add manual products/);
  assert.match(preview, /origin === 'PINNED'/);
  assert.match(preview, /fallbackStrategy/);
  assert.match(preview, /categorySort/);
  assert.match(editor, /pinned_product_ids/);
  assert.match(editor, /HomepageSectionProductPreview/);
  assert.match(settingsView, /replaceHomepageProductSectionPins/);
  assert.match(settingsApi, /homepage-sections\/\$\{id\}\/pinned-products/);
  assert.match(settingsApi, /homepage-sections\/preview/);
  assert.match(schema, /pinned_product_ids: z\.array\(z\.string\(\)\.uuid\(\)\)\.max\(60\)/);
});
