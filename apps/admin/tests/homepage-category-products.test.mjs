import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const readRepoFile = (...segments) => readFile(path.join(repoRoot, ...segments), 'utf8');

test('admin configures automatic category products for a homepage section', async () => {
  const [schema, editor, view, api, categorySelect] = await Promise.all([
    readRepoFile('apps', 'admin', 'app', 'schema', 'settings.schema.ts'),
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
    readRepoFile(
      'apps',
      'admin',
      'app',
      'features',
      'categories',
      'components',
      'CategorySelect.tsx',
    ),
  ]);

  assert.match(schema, /selection_mode: z\.enum\(\['DEFAULT_ALGORITHM', 'MANUAL', 'CATEGORY'\]\)/);
  assert.match(schema, /section\.selection_mode === 'CATEGORY'/);
  assert.match(editor, /Category products/);
  assert.match(editor, /Include subcategories/);
  assert.match(editor, /BEST_SELLERS/);
  assert.match(editor, /activeOnly/);
  assert.match(view, /updateHomepageProductSectionSource/);
  assert.match(api, /homepage-sections\/\$\{id\}\/source/);
  assert.match(categorySelect, /activeOnly && !item\.is_active/);
});
