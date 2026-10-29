import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const filename = fileURLToPath(
  new URL('../app/views/settings/components/HomepageSectionProductCard.tsx', import.meta.url),
);
const localRequire = createRequire(filename);
const loadedModule = { exports: {} };
const source = ts.transpileModule(readFileSync(filename, 'utf8'), {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    jsx: ts.JsxEmit.ReactJSX,
    esModuleInterop: true,
  },
}).outputText;
const dateFile = fileURLToPath(
  new URL('../../../packages/shared/src/utils/date.ts', import.meta.url),
);
const dateModule = { exports: {} };
new Function(
  'require',
  'module',
  'exports',
  ts.transpileModule(readFileSync(dateFile, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText,
)(localRequire, dateModule, dateModule.exports);
new Function('require', 'module', 'exports', source)(
  (specifier) => {
    if (specifier === '@repo/shared') return dateModule.exports;
    if (specifier === '@/app/components/Badge') return { Badge: () => null };
    if (specifier === '@repo/ui/button') return { Button: () => null };
    if (specifier === '@repo/ui/lib/utils')
      return { cn: (...values) => values.filter(Boolean).join(' ') };
    if (specifier === 'next/image') return { __esModule: true, default: () => null };
    return localRequire(specifier);
  },
  loadedModule,
  loadedModule.exports,
);

const { HomepageSectionProductCard } = loadedModule.exports;
const product = {
  id: '1',
  name: 'Product',
  images: [],
  quantity: 1,
  base_price: 5,
  sale_price: null,
  view_count: 1234,
  sold_count: 56,
  created_at: '2026-10-02T10:00:00.000Z',
};
const render = (metric, overrides = {}) =>
  renderToStaticMarkup(
    createElement(HomepageSectionProductCard, {
      product: { ...product, ...overrides },
      metric,
    }),
  );

test('system sections show their corresponding product metric', () => {
  const views = render('MOST_VIEWED');
  assert.match(views, /Views/);
  assert.match(views, /1,234/);
  assert.doesNotMatch(views, /Sold|Created/);
  const sales = render('BEST_SELLERS');
  assert.match(sales, /Sold/);
  assert.match(sales, /56/);
  assert.doesNotMatch(sales, /Views|Created/);
  const latest = render('LATEST_PRODUCTS');
  assert.match(latest, /Created/);
  assert.match(latest, /Oct 2, 2026/);
  assert.doesNotMatch(latest, /Views|Sold/);
});

test('missing metrics stay distinguishable from zero, and custom sections have no metric', () => {
  assert.match(render('MOST_VIEWED', { view_count: 0 }), />0</);
  assert.match(render('MOST_VIEWED', { view_count: undefined }), /—/);
  assert.match(render('BEST_SELLERS', { sold_count: undefined }), /—/);
  assert.match(render('LATEST_PRODUCTS', { created_at: 'invalid' }), /—/);
  assert.doesNotMatch(render('NONE'), /Views|Sold|Created/);
});
