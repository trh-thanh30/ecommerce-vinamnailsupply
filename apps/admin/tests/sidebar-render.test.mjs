import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { createElement, forwardRef } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const cache = new Map();
function load(url) {
  const filename = fileURLToPath(url);
  if (cache.has(filename)) return cache.get(filename);
  const loadedModule = { exports: {} };
  const localRequire = createRequire(filename);
  const output = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  }).outputText;
  new Function('require', 'module', 'exports', output)(
    (specifier) => {
      if (specifier === './sidebar-navigation') {
        return load(new URL('../app/components/layout/sidebar-navigation.ts', import.meta.url));
      }
      if (specifier === '@repo/ui/lib/utils') {
        return load(new URL('../../../packages/ui/src/lib/utils.ts', import.meta.url));
      }
      if (specifier === 'next/link') {
        return forwardRef(function TestLink(props, ref) {
          return createElement('a', { ...props, ref });
        });
      }
      return localRequire(specifier);
    },
    loadedModule,
    loadedModule.exports,
  );
  cache.set(filename, loadedModule.exports);
  return loadedModule.exports;
}

const { sidebarGroups } = load(
  new URL('../app/components/layout/sidebar-navigation.ts', import.meta.url),
);
const { SidebarNavItem } = load(
  new URL('../app/components/layout/sidebar-nav-item.tsx', import.meta.url),
);
const products = sidebarGroups.find((group) => group.label === 'Catalog').items[0];

test('an active import initially opens its parent and marks only the matching child', () => {
  const html = renderToStaticMarkup(
    createElement(SidebarNavItem, {
      item: products,
      activeHref: '/products/import',
      collapsed: false,
      onNavigate: () => {},
    }),
  );
  assert.match(html, /<button[^>]*aria-expanded="true"[^>]*aria-controls=/);
  assert.match(html, /href="\/products\/import"[^>]*aria-current="page"/);
  assert.equal((html.match(/aria-current="page"/g) ?? []).length, 1);
  assert.match(html, /Products list/);
  assert.match(html, /Import products/);
  assert.doesNotMatch(html, /inert=""|bg-foreground|shadow-sm/);
});

test('inactive expanded-sidebar groups keep hidden links inert', () => {
  const html = renderToStaticMarkup(
    createElement(SidebarNavItem, {
      item: products,
      activeHref: '/orders',
      collapsed: false,
      onNavigate: () => {},
    }),
  );
  assert.match(html, /aria-expanded="false"/);
  assert.match(html, /aria-hidden="true" inert=""/);
  assert.doesNotMatch(html, /aria-current="page"/);
});

test('compact groups expose a labelled menu trigger instead of navigating to the parent', () => {
  const html = renderToStaticMarkup(
    createElement(SidebarNavItem, {
      item: products,
      activeHref: '/products/import',
      collapsed: true,
      onNavigate: () => {},
    }),
  );
  assert.match(html, /aria-label="Products"/);
  assert.match(html, /aria-haspopup="menu"/);
  assert.doesNotMatch(html, /<a\b/);
  assert.doesNotMatch(html, /Import products/);
});

test('compact leaf links retain accessible labels and their original destination', () => {
  const item = sidebarGroups.find((group) => group.label === 'Dashboard').items[0];
  const html = renderToStaticMarkup(
    createElement(SidebarNavItem, {
      item,
      activeHref: '/',
      collapsed: true,
      onNavigate: () => {},
    }),
  );
  assert.match(html, /href="\/"/);
  assert.match(html, /aria-label="Overview"/);
  assert.match(html, /aria-current="page"/);
});
