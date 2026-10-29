import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

test('category pagination waits for fresh products before smoothly scrolling', async () => {
  const [listPagination, paginationLink, categoryView, subCategoryView, deferredScrollHook] =
    await Promise.all([
      readFile(
        path.join(repoRoot, 'apps', 'main', 'app', 'components', 'ui', 'ListPagination.tsx'),
        'utf8',
      ),
      readFile(
        path.join(repoRoot, 'apps', 'main', 'app', 'components', 'ui', 'Pagination-Shadcn.tsx'),
        'utf8',
      ),
      readFile(
        path.join(repoRoot, 'apps', 'main', 'app', 'views', 'product-category', 'CategoryView.tsx'),
        'utf8',
      ),
      readFile(
        path.join(
          repoRoot,
          'apps',
          'main',
          'app',
          'views',
          'product-category',
          'SubCategoryView.tsx',
        ),
        'utf8',
      ),
      readFile(
        path.join(repoRoot, 'apps', 'main', 'app', 'hooks', 'useDeferredPaginationScroll.ts'),
        'utf8',
      ),
    ]);

  assert.match(listPagination, /scrollBehavior = 'smooth'/);
  assert.match(listPagination, /scrollBehavior=\{scrollBehavior\}/);
  assert.match(paginationLink, /scrollBehavior\?: ScrollBehavior/);
  assert.match(paginationLink, /scrollOnClick\?: boolean/);
  assert.match(paginationLink, /behavior: scrollBehavior/);

  for (const view of [categoryView, subCategoryView]) {
    assert.match(view, /useDeferredPaginationScroll/);
    assert.match(view, /onPageChange=\{handlePageChange\}/);
    assert.match(view, /scrollOnClick=\{false\}/);
  }

  assert.match(deferredScrollHook, /pendingPageRef\.current !== currentPage/);
  assert.match(deferredScrollHook, /behavior: 'smooth'/);
  assert.match(deferredScrollHook, /requestAnimationFrame/);
});
