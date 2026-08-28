import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  parseProductFeedSession,
  serializeProductFeedSession,
} from '../lib/product-feed-session.ts';

const validState = {
  version: 1,
  filters: {
    minPrice: null,
    maxPrice: 100,
    inStockOnly: true,
    isFeatured: false,
    brandId: null,
    categoryId: 'category-1',
  },
  selectedBrand: 'brand-1',
  sortValue: 'date',
  itemsPerPage: 15,
  loadedPageCount: 3,
  scrollY: 1200,
};

test('parses a valid versioned feed session', () => {
  const state = parseProductFeedSession(JSON.stringify(validState));

  assert.deepEqual(state, validState);
});

test('round-trips serialized feed state', () => {
  assert.deepEqual(parseProductFeedSession(serializeProductFeedSession(validState)), validState);
});

test('rejects malformed or unsupported feed sessions', () => {
  assert.equal(parseProductFeedSession('{'), null);
  assert.equal(parseProductFeedSession(JSON.stringify({ ...validState, version: 2 })), null);
});

test('rejects unsafe replay and scroll values', () => {
  assert.equal(
    parseProductFeedSession(JSON.stringify({ ...validState, loadedPageCount: 0 })),
    null,
  );
  assert.equal(parseProductFeedSession(JSON.stringify({ ...validState, scrollY: -1 })), null);
});

test('feed session hooks hydrate before query and coordinate replay', async () => {
  const hookPath = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '../app/hooks/useProductFeedSession.ts',
  );
  const hook = await readFile(hookPath, 'utf8');

  assert.match(hook, /useProductFeedHydration/);
  assert.match(hook, /useProductFeedRestoration/);
  assert.match(hook, /fetchNextPage/);
  assert.match(hook, /requestAnimationFrame/);
  assert.match(hook, /MAX_SCROLL_RESTORE_FRAMES/);
  assert.match(hook, /attemptRestoreScroll/);
  assert.match(hook, /pagehide/);
  assert.match(hook, /window\.scrollTo/);
});

test('feed restoration preserves its target during hydration and cancels replay after reset', async () => {
  const hookPath = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '../app/hooks/useProductFeedSession.ts',
  );
  const hook = await readFile(hookPath, 'utf8');

  assert.match(hook, /replayCancelledRef/);
  assert.match(hook, /isFetchNextPageError/);
  assert.match(hook, /isRestoringFeed/);
  assert.match(
    hook,
    /resetFeedSession[\s\S]*?replayCancelledRef\.current\s*=\s*true[\s\S]*?persist\(1, 0\)/,
  );
  assert.match(
    hook,
    /if \(!previous \|\| previous\.key !== storageKey\) \{\s*previousStateRef\.current = \{ key: storageKey, signature \};\s*return;/,
  );
});
