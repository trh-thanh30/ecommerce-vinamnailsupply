import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const filename = fileURLToPath(
  new URL('../app/components/layout/CategoryMegaMenu.tsx', import.meta.url),
);
const localRequire = createRequire(filename);
const loadedModule = { exports: {} };
const output = ts.transpileModule(readFileSync(filename, 'utf8'), {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    jsx: ts.JsxEmit.ReactJSX,
    esModuleInterop: true,
  },
}).outputText;
new Function('require', 'module', 'exports', output)(
  (name) => {
    if (name === 'next/navigation') return { usePathname: () => '/' };
    if (name === 'next/link')
      return { __esModule: true, default: (props) => React.createElement('a', props) };
    return localRequire(name);
  },
  loadedModule,
  loadedModule.exports,
);
const { CategoryMegaMenu } = loadedModule.exports;
const category = { id: 'collection', name: 'Every Hue', slug: 'every-hue' };
const child = { id: 'child', name: 'Nail colours', slug: 'nail-colours', children: [] };
const render = (parentCategory, isOpen = true) =>
  renderToStaticMarkup(
    React.createElement(CategoryMegaMenu, { parentCategory, isOpen, onClose: () => {} }),
  );

test('categories without children never render an empty panel or its footer', () => {
  for (const children of [[], undefined, null]) {
    assert.equal(render({ ...category, children }), '');
  }
});

test('categories with children keep their category links and parent destination', () => {
  const markup = render({ ...category, children: [child] });
  assert.match(markup, /href="\/product-category\/nail-colours"/);
  assert.match(markup, /href="\/product-category\/every-hue"/);
  assert.match(markup, /Nail colours/);
});

test('closed menus and absent categories render nothing', () => {
  assert.equal(render(null), '');
  assert.equal(render({ ...category, children: [child] }, false), '');
});
