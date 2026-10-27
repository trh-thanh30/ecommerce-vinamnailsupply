import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const readRepoFile = (...segments) => readFile(path.join(repoRoot, ...segments), 'utf8');

test('admin edits system homepage sections without exposing their algorithms', async () => {
  const [schema, form, sectionEditor, api, controller, revalidationRoute] = await Promise.all([
    readRepoFile('apps', 'admin', 'app', 'schema', 'settings.schema.ts'),
    readRepoFile(
      'apps',
      'admin',
      'app',
      'views',
      'settings',
      'components',
      'StorefrontSettingForm.tsx',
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
    readRepoFile('apps', 'admin', 'app', 'features', 'settings', 'api', 'settings.api.ts'),
    readRepoFile(
      'apps',
      'api',
      'src',
      'module',
      'settings',
      'controllers',
      'settings.controller.ts',
    ),
    readRepoFile('apps', 'main', 'app', 'api', 'revalidate', 'storefront-setting', 'route.ts'),
  ]);

  assert.match(schema, /homepage_product_sections/);
  assert.match(schema, /\.int\(\)\.min\(1\)\.max\(60\)/);
  assert.match(form, /HomepageProductSectionsSection/);
  assert.match(sectionEditor, /Section name/);
  assert.match(sectionEditor, /Products shown/);
  assert.match(sectionEditor, /Show on homepage/);
  assert.match(sectionEditor, /System section/);
  assert.doesNotMatch(sectionEditor, /name=.*fallback_strategy/);
  assert.doesNotMatch(sectionEditor, /Delete/);
  assert.match(api, /storefront\/homepage-sections\/\$\{id\}/);
  assert.match(controller, /@Roles\(\[user_role\.ADMIN\]\)/);
  assert.match(revalidationRoute, /revalidateTag\('storefront-setting'\)/);
});
