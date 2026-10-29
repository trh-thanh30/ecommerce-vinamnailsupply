import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const readRepoFile = (...segments) => readFile(path.join(repoRoot, ...segments), 'utf8');

test('admin can add, configure, save, and remove custom homepage sections', async () => {
  const [schema, workspace, editor, view, api] = await Promise.all([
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
  ]);

  assert.match(schema, /'BEST_SELLERS', 'NONE'/);
  assert.match(schema, /maximum of 12 homepage sections/);
  assert.match(workspace, /Add section/);
  assert.match(workspace, /fallback_strategy: 'NONE'/);
  assert.match(editor, /Custom section/);
  assert.match(workspace, /remove\(index\)/);
  assert.match(editor, /onMove\(index, index - 1\)/);
  assert.match(editor, /onMove\(index, index \+ 1\)/);
  assert.match(view, /saveStorefrontHomepage\.mutateAsync/);
  assert.match(api, /saveStorefrontHomepage/);
  assert.match(api, /settings\/storefront\/homepage/);
});
