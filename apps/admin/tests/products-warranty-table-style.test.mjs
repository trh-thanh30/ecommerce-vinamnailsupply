import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = (file) => readFile(new URL(`../app/${file}`, import.meta.url), 'utf8');

test('Products uses the same Warranty-style status badge on desktop and mobile', async () => {
  const products = await read('views/products/ProductListView.tsx');
  const badge = await read('views/products/components/ProductStatusBadge.tsx');
  const sharedBadge = await read('components/Badge.tsx');
  assert.equal((products.match(/<ProductStatusBadge/g) ?? []).length, 3);
  assert.match(badge, /<Badge variant=\{variant\}/);
  assert.match(sharedBadge, /bg-emerald-50 text-emerald-700/);
  assert.doesNotMatch(badge, /rounded-full|font-semibold/);
  assert.doesNotMatch(
    products,
    /bg-gray-100 py-1 px-2 rounded-md|bg-gray-100 text-muted-foreground font-semibold/,
  );
  assert.match(products, /product.tags.map\(\(tag\) => tag.name\).join\(', '\)/);
});

test('Products inherits the shared compact style without page-specific table classes', async () => {
  const products = await read('views/products/ProductListView.tsx');
  assert.doesNotMatch(products, /tableClassName=|tableContainerClassName=/);
  assert.match(products, /renderMobileCard=\{renderMobileCard\}/);
  assert.match(products, /onSort=\{handleSort\}/);
  assert.match(products, /renderSubRow=\{renderSubRow\}/);
});

test('shared table defaults to compact Warranty styles and lets the page handle vertical scroll', async () => {
  const table = await read('components/data-table/data-table.tsx');
  assert.match(table, /w-max min-w-full table-auto border-collapse/);
  assert.match(table, /h-11 px-3 text-xs font-medium uppercase/);
  assert.match(table, /px-3 py-3 whitespace-nowrap/);
  assert.match(table, /border-slate-200 dark:border-slate-800/);
  assert.doesNotMatch(table, /overflow-y-auto|md:max-h-144|md:h-full/);
  assert.match(table, /relative min-w-0 overflow-x-auto rounded-md/);
  assert.doesNotMatch(table, /border-separate|shadow-sm|tableClassName/);
  assert.match(table, /renderMobileCard && 'hidden md:block'/);
  assert.match(table, /colSpan=\{columns.length\} className="p-0 border-b-0"/);
});

test('desktop actions use a compact overflow control and retain delete confirmation', async () => {
  const products = await read('views/products/ProductListView.tsx');
  const actions = await read('views/products/components/ProductTableActions.tsx');
  const menu = await read('components/data-table/DesktopTableActions.tsx');
  assert.match(products, /<ProductTableActions/);
  assert.match(menu, /<MoreHorizontal/);
  assert.match(actions, /label=\{`Actions for \$\{product.name\}`\}/);
  assert.match(actions, /href: `\/products\/details\/\$\{product.slug\}`/);
  assert.match(menu, /<ConfirmDialog/);
  assert.match(actions, /confirm:/);
  assert.match(actions, /onSelect: onDelete/);
  assert.match(menu, /setIsOpen\(false\)/);
});
