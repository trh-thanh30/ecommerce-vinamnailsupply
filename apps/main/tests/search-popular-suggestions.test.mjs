import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('popular search suggestions show 15 initially and can expand or collapse', async () => {
  const searchBar = await readFile(
    path.join(appRoot, 'app/components/products/SearchBar.tsx'),
    'utf8',
  );

  assert.match(searchBar, /POPULAR_SUGGESTIONS_PAGE_SIZE = 15/);
  assert.match(searchBar, /visiblePopularSuggestions = allPopularSuggestions\.slice/);
  assert.match(searchBar, /Show more/);
  assert.match(searchBar, /Show less/);
  assert.match(searchBar, /onClick=\{togglePopularSuggestions\}/);
  assert.match(searchBar, /aria-expanded=\{arePopularSuggestionsExpanded\}/);
});
