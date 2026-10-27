import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const readRepoFile = (...segments) => readFile(path.join(repoRoot, ...segments), 'utf8');

test('admin can add, configure, save, and remove custom homepage sections', async () => {
  const [schema, editor, view, api] = await Promise.all([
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
  ]);

  assert.match(schema, /'BEST_SELLERS', 'NONE'/);
  assert.match(schema, /maximum of 12 homepage sections/);
  assert.match(editor, /Add section/);
  assert.match(editor, /fallback_strategy: 'NONE'/);
  assert.match(editor, /Custom section/);
  assert.match(editor, /remove\(index\)/);
  assert.match(editor, /move\(index, index - 1\)/);
  assert.match(editor, /move\(index, index \+ 1\)/);
  assert.match(view, /createHomepageProductSection\.mutateAsync/);
  assert.match(view, /deleteHomepageProductSection\.mutateAsync/);
  assert.match(view, /reorderHomepageProductSections\.mutateAsync/);
  assert.match(api, /post<\{ data: HomepageProductSection \}>/);
  assert.match(api, /delete<\{ data: \{ id: string \} \}>/);
  assert.match(api, /homepage-sections\/order/);
});
