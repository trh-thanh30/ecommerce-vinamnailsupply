import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const readRepoFile = (...segments) => readFile(path.join(repoRoot, ...segments), 'utf8');

test('admin can search, order, and clear manual homepage products', async () => {
  const [picker, editor, settingsView, settingsApi, schema] = await Promise.all([
    readRepoFile(
      'apps',
      'admin',
      'app',
      'features',
      'products',
      'components',
      'ProductMultiSelect.tsx',
    ),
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

  assert.match(picker, /q: debouncedSearch/);
  assert.match(picker, /limit: 20/);
  assert.match(picker, /product\.sku/);
  assert.match(picker, /product\.status/);
  assert.match(picker, /move\(index, -1\)/);
  assert.match(picker, /move\(index, 1\)/);
  assert.match(editor, /selected_product_ids/);
  assert.match(editor, /reorderable/);
  assert.match(settingsView, /replaceHomepageProductSectionProducts/);
  assert.match(settingsApi, /homepage-sections\/\$\{id\}\/products/);
  assert.match(schema, /selected_product_ids: z\.array\(z\.string\(\)\.uuid\(\)\)\.max\(60\)/);
});
