import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const adminBadge = new URL('../app/components/Badge.tsx', import.meta.url);
const uiBadge = new URL('../../../packages/ui/src/badge.tsx', import.meta.url);
const uiUtils = new URL('../../../packages/ui/src/lib/utils.ts', import.meta.url);
const cache = new Map();

function load(url) {
  const filename = fileURLToPath(url);
  if (cache.has(filename)) return cache.get(filename);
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
    (specifier) => {
      if (specifier === '@repo/ui/badge') return load(uiBadge);
      if (specifier === '@repo/ui/lib/utils' || specifier === './lib/utils') return load(uiUtils);
      return localRequire(specifier);
    },
    loadedModule,
    loadedModule.exports,
  );
  cache.set(filename, loadedModule.exports);
  return loadedModule.exports;
}

const { Badge } = load(adminBadge);

test('record views and features do not bypass the Admin badge with styled status spans', () => {
  for (const directory of ['views', 'features']) {
    const root = new URL(`../app/${directory}/`, import.meta.url);
    for (const file of readdirSync(root, { recursive: true })) {
      if (!file.endsWith('.tsx') || file.includes('not-found')) continue;
      const text = readFileSync(new URL(file.replaceAll('\\', '/'), root), 'utf8');
      const source = ts.createSourceFile(
        file,
        text,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX,
      );
      const lucideIcons = new Set(
        source.statements
          .filter(
            (statement) =>
              ts.isImportDeclaration(statement) &&
              statement.moduleSpecifier.text === 'lucide-react',
          )
          .flatMap((statement) => statement.importClause?.namedBindings?.elements ?? [])
          .map((element) => element.name.text),
      );
      function visit(node) {
        if (
          ts.isJsxSelfClosingElement(node) &&
          node.tagName.getText(source) === 'span' &&
          /h-1\.5 w-1\.5/.test(node.getText(source)) &&
          ts.isJsxElement(node.parent)
        ) {
          assert.equal(
            node.parent.openingElement.tagName.getText(source),
            'li',
            `${directory}/${file}: status dot bypasses shared badge; list bullets are allowed`,
          );
        }
        if (ts.isJsxOpeningElement(node) && node.tagName.getText(source) === 'span') {
          const decorativeIcon =
            ts.isJsxElement(node.parent) &&
            node.parent.children.every(
              (child) =>
                (ts.isJsxText(child) && !child.text.trim()) ||
                (ts.isJsxSelfClosingElement(child) &&
                  lucideIcons.has(child.tagName.getText(source))),
            );
          const style =
            node.attributes.properties
              .find((p) => p.name?.getText(source) === 'className')
              ?.getText(source) ?? '';
          assert.ok(
            decorativeIcon || !(/rounded-(md|full)/.test(style) && /bg-|BadgeClass/.test(style)),
            `${directory}/${file}: styled badge span bypasses shared component`,
          );
        }
        ts.forEachChild(node, visit);
      }
      visit(source);
    }
  }
});

test('directory date cells do not keep bold typography from their old table designs', () => {
  for (const file of [
    'products/ProductListView.tsx',
    'categories/CategoryListView.tsx',
    'reviews/ReviewListView.tsx',
    'orders/OrderRefundListView.tsx',
  ]) {
    const text = readFileSync(new URL(`../app/views/${file}`, import.meta.url), 'utf8');
    const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    function visit(node) {
      if (ts.isObjectLiteralExpression(node)) {
        const header = node.properties.find((p) => p.name?.getText(source) === 'header')
          ?.initializer?.text;
        const cell = node.properties.find((p) => p.name?.getText(source) === 'cell')?.initializer;
        if (cell && /^(Created(?: At)?|Updated|Last Updated|Date Range)$/i.test(header ?? ''))
          assert.doesNotMatch(cell.getText(source), /font-(?:semibold|bold)/, file);
      }
      ts.forEachChild(node, visit);
    }
    visit(source);
  }
});

test('rendered Admin success badge overrides legacy page colors and geometry', () => {
  const html = renderToStaticMarkup(
    createElement(
      Badge,
      {
        variant: 'success',
        className: 'rounded-full bg-emerald-100 text-emerald-500 font-bold shadow-sm uppercase',
      },
      'Active',
    ),
  );
  const classes = new Set(html.match(/class="([^"]+)"/)[1].split(' '));
  for (const name of [
    'bg-emerald-50',
    'text-emerald-700',
    'rounded-md',
    'font-medium',
    'border-0',
    'shadow-none',
    'normal-case',
  ])
    assert.ok(classes.has(name), name);
  for (const name of [
    'bg-emerald-100',
    'text-emerald-500',
    'rounded-full',
    'font-bold',
    'font-semibold',
    'shadow-sm',
    'uppercase',
  ])
    assert.ok(!classes.has(name), name);
  assert.match(html, /^<span /);
  assert.match(html, />Active<\/span>$/);
});

test('all semantic variants render the shared soft palette', () => {
  for (const [variant, color] of [
    ['success', 'emerald'],
    ['warning', 'amber'],
    ['error', 'red'],
    ['pending', 'blue'],
    ['info', 'sky'],
    ['accent', 'violet'],
  ]) {
    const html = renderToStaticMarkup(createElement(Badge, { variant }, 'Status'));
    assert.ok(html.includes(`bg-${color}-50`), variant);
    assert.ok(html.includes(`text-${color}-700`), variant);
  }
});
