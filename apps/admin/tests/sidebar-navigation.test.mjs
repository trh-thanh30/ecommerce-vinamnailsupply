import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import ts from 'typescript';

const filename = fileURLToPath(
  new URL('../app/components/layout/sidebar-navigation.ts', import.meta.url),
);
const loadedModule = { exports: {} };
const output = ts.transpileModule(readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true },
}).outputText;
new Function('require', 'module', 'exports', output)(
  createRequire(filename),
  loadedModule,
  loadedModule.exports,
);
const { sidebarGroups, getActiveSidebarHref, isSidebarMenu } = loadedModule.exports;

test('catalog imports are children of their respective product/category groups', () => {
  const catalog = sidebarGroups.find((group) => group.label === 'Catalog');
  for (const [label, prefix, children] of [
    ['Products', '/products', ['Products list', 'Import products']],
    ['Categories', '/categories', ['Categories list', 'Import categories']],
  ]) {
    const parent = catalog.items.find((item) => item.label === label);
    assert.ok(isSidebarMenu(parent));
    assert.equal(parent.href, undefined, 'parent expands its submenu rather than navigating');
    assert.deepEqual(
      parent.children.map((child) => child.label),
      children,
    );
    assert.deepEqual(
      parent.children.map((child) => child.href),
      [prefix, `${prefix}/import`],
    );
    assert.ok(!catalog.items.some((item) => item.href === `${prefix}/import`));
  }
});

test('the most specific child route is selected for imports and detail routes', () => {
  for (const [pathname, expected] of [
    ['/products', '/products'],
    ['/products/details/liner', '/products'],
    ['/products/import', '/products/import'],
    ['/products/import/session-1', '/products/import'],
    ['/categories/import', '/categories/import'],
    ['/categories/category-1', '/categories'],
    ['/reviews/reports/report-1', '/reviews/reports'],
    ['/settings/storefront', '/settings/storefront'],
    ['/settings/storefront/homepage-sections', '/settings/storefront/homepage-sections'],
    ['/settings/banner', '/settings/banner'],
    ['/settings/invoice', '/settings/invoice'],
    ['/settings/loyalty-points', '/settings/loyalty-points'],
  ])
    assert.equal(getActiveSidebarHref(pathname), expected, pathname);
});

test('route matching respects path boundaries and keeps root selection exact', () => {
  assert.equal(getActiveSidebarHref('/'), '/');
  assert.equal(getActiveSidebarHref('/products/imported'), '/products');
  assert.equal(getActiveSidebarHref('/products-other'), undefined);
  assert.equal(getActiveSidebarHref('/unknown'), undefined);
});

test('legacy shipping URLs highlight the existing shipping menu', () => {
  for (const pathname of [
    '/shipping',
    '/shipping/new',
    '/shipping-fees',
    '/shipping-fees/rate-1',
  ]) {
    assert.equal(getActiveSidebarHref(pathname), '/shipping', pathname);
  }
});

test('all original navigation destinations remain available once', () => {
  const hrefs = sidebarGroups
    .flatMap((group) =>
      group.items.flatMap((item) => (isSidebarMenu(item) ? item.children : [item])),
    )
    .map((item) => item.href);
  assert.equal(new Set(hrefs).size, hrefs.length);
  assert.deepEqual(
    [...hrefs].sort(),
    [
      '/',
      '/products',
      '/products/import',
      '/categories',
      '/categories/import',
      '/brands',
      '/media',
      '/inventory',
      '/inventory-logs',
      '/orders',
      '/order-refunds',
      '/reviews',
      '/reviews/reports',
      '/coupons',
      '/vat',
      '/shipping',
      '/customers',
      '/wholesale-applications',
      '/settings/profile',
      '/settings/storefront',
      '/settings/storefront/homepage-sections',
      '/settings/banner',
      '/settings/loyalty-points',
      '/settings/invoice',
    ].sort(),
  );
});
