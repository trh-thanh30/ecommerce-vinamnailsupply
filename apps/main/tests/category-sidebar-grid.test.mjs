import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

const readMainFile = (...segments) =>
  readFile(path.join(repoRoot, 'apps', 'main', ...segments), 'utf8');

test('category product grids use four compact columns only while the category sidebar is open', async () => {
  const [sidebar, categoryView, subCategoryView, skeleton] = await Promise.all([
    readMainFile('app', 'views', 'product-category', 'components', 'CategoryFilterSidebar.tsx'),
    readMainFile('app', 'views', 'product-category', 'CategoryView.tsx'),
    readMainFile('app', 'views', 'product-category', 'SubCategoryView.tsx'),
    readMainFile('app', 'components', 'products', 'ProductGridSkeleton.tsx'),
  ]);

  assert.match(sidebar, /isOpen: boolean/);
  assert.match(sidebar, /id="product-category-sidebar"/);
  assert.match(sidebar, /onOpenChange\(!isOpen\)/);
  assert.match(sidebar, /aria-controls="product-category-sidebar-content"/);
  assert.match(sidebar, /Hide categories/);

  for (const view of [categoryView, subCategoryView]) {
    assert.match(
      view,
      /const \[isCategorySidebarOpen, setIsCategorySidebarOpen\] = useState\(true\)/,
    );
    assert.match(view, /isOpen=\{isCategorySidebarOpen\}/);
    assert.match(view, /onOpenChange=\{setIsCategorySidebarOpen\}/);
    assert.match(view, /isCategorySidebarOpen && gridCols !== 1 && 'xl:grid-cols-4 xl:gap-3'/);
    assert.match(view, /transition-\[grid-template-columns,gap\] duration-300 ease-in-out/);
    assert.match(view, /\[&>\*\]:transition-\[width,transform\]/);
    assert.match(view, /<motion\.div/);
    assert.match(view, /transition=\{\{ duration: 0\.3, ease: 'easeInOut' \}\}/);
    assert.match(view, /gridClassName=\{/);
  }

  assert.match(skeleton, /gridClassName\?: string/);
  assert.match(skeleton, /getGridClasses\(gridCols\),\s+gridClassName/);
  assert.match(skeleton, /transition-\[grid-template-columns,gap\] duration-300 ease-in-out/);
});
