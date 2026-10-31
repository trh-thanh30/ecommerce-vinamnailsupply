import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import ts from 'typescript';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';

const require = createRequire(import.meta.url);
function loadMeta() {
  const source = readFileSync(
    new URL('../app/components/products/ProductCardMeta.tsx', import.meta.url),
    'utf8',
  );
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const mocks = {
    '@/app/utils/format-count': { formatCompactCount: (value) => String(value) },
    '@/lib/utils': { cn: (...parts) => parts.filter(Boolean).join(' ') },
  };
  const loadedModule = { exports: {} };
  new Function('require', 'module', 'exports', output)(
    (name) => mocks[name] ?? require(name),
    loadedModule,
    loadedModule.exports,
  );
  return loadedModule.exports.default;
}
const Meta = loadMeta();

for (const [showViews, showSold] of [
  [true, true],
  [true, false],
  [false, true],
  [false, false],
]) {
  test(`product metrics respect showViews=${showViews}, showSold=${showSold}`, () => {
    const html = renderToStaticMarkup(
      Meta({ viewCount: 123, soldCount: 456, showViews, showSold }),
    );
    assert.equal(html.includes('123'), showViews);
    assert.equal(html.includes('456'), showSold);
    assert.equal(html.includes(' sold'), showSold);
    if (!showViews && !showSold) assert.equal(html, '');
    if (!showViews || !showSold)
      assert.ok(!html.includes('h-1 w-1'), 'separator requires both visible metrics');
  });
}

test('defaults retain current display and zero metrics stay hidden', () => {
  const html = renderToStaticMarkup(Meta({ viewCount: 123, soldCount: 456 }));
  assert.ok(html.includes('123') && html.includes('456'));
  const empty = renderToStaticMarkup(Meta({ viewCount: 0, soldCount: 0 }));
  assert.ok(empty.includes('aria-hidden="true"'));
  assert.ok(!empty.includes(' sold'));
});

test('one shared settings read supplies all card consumers, including initial disabled values', () => {
  let reads = 0;
  const initialSetting = { show_product_views: false, show_products_sold: true };
  const source = readFileSync(
    new URL('../app/providers/StorefrontSettingsProvider.tsx', import.meta.url),
    'utf8',
  );
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const loadedModule = { exports: {} };
  const mocks = {
    '@/app/hooks/useStorefrontSetting': {
      useStorefrontSetting: (initial) => {
        reads++;
        assert.equal(initial, initialSetting);
        return { data: initial };
      },
    },
    '@repo/shared': {
      DEFAULT_STOREFRONT_SETTING_VALUES: { show_product_views: true, show_products_sold: true },
    },
  };
  new Function('require', 'module', 'exports', output)(
    (name) => mocks[name] ?? require(name),
    loadedModule,
    loadedModule.exports,
  );
  const { StorefrontSettingsProvider, useProductMetricsSettings } = loadedModule.exports;
  function Card() {
    const settings = useProductMetricsSettings();
    return createElement('span', null, JSON.stringify(settings));
  }
  const html = renderToStaticMarkup(
    createElement(
      StorefrontSettingsProvider,
      { initialSetting },
      [1, 2, 3].map((id) => createElement(Card, { key: id })),
    ),
  );
  assert.equal(reads, 1, 'settings are read once by the provider, not per card');
  assert.equal(
    (html.match(/false/g) ?? []).length,
    3,
    'all cards use the saved disabled state on first render',
  );
});

for (const [views, sold] of [
  [true, true],
  [true, false],
  [false, true],
  [false, false],
]) {
  test(`product details respect the same global settings: views=${views}, sold=${sold}`, () => {
    const source = readFileSync(
      new URL('../app/(shop)/product-category/components/AdditionalInfo.tsx', import.meta.url),
      'utf8',
    );
    const output = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
    }).outputText;
    const loadedModule = { exports: {} };
    const mocks = {
      '@/app/providers/StorefrontSettingsProvider': {
        useProductMetricsSettings: () => ({ show_product_views: views, show_products_sold: sold }),
      },
    };
    new Function('require', 'module', 'exports', output)(
      (name) => mocks[name] ?? require(name),
      loadedModule,
      loadedModule.exports,
    );
    const html = renderToStaticMarkup(
      createElement(loadedModule.exports.default, {
        product: { id: 'product-1', sku: 'SKU1', tags: [], view_count: 123, sold_count: 456 },
      }),
    );
    assert.equal(html.includes('VIEWS'), views);
    assert.equal(html.includes('SOLD'), sold);
    assert.ok(html.includes('SKU1'), 'other product information must remain visible');
  });
}
