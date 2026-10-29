import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import ts from 'typescript';

const filename = fileURLToPath(
  new URL('../app/views/settings/utils/homepage-product-replacement.ts', import.meta.url),
);
const loadedModule = { exports: {} };
const output = ts.transpileModule(readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;
new Function('require', 'module', 'exports', output)(
  createRequire(filename),
  loadedModule,
  loadedModule.exports,
);
const { getHomepageReplacementProduct, getHomepageDraftState } = loadedModule.exports;
const item = (id, origin = 'ALGORITHM') => ({ product: { id, name: id }, origin });
const items = [item('a'), item('b'), item('c')];

test('adding an outside product to a full section replaces the last automatic product', () => {
  assert.equal(getHomepageReplacementProduct(items, [], [], 3, 'new')?.id, 'c');
});

test('pinning a product already visible does not replace another product', () => {
  assert.equal(getHomepageReplacementProduct(items, [], [], 3, 'b'), undefined);
});

test('an underfilled section and a larger limit do not need replacement confirmation', () => {
  assert.equal(getHomepageReplacementProduct(items, [], [], 4, 'new'), undefined);
  assert.equal(getHomepageReplacementProduct(items.slice(0, 2), [], [], 3, 'new'), undefined);
});

test('successive unsaved pins replace successive automatic products', () => {
  assert.equal(getHomepageReplacementProduct(items, ['new'], [], 3, 'next')?.id, 'b');
  assert.equal(getHomepageReplacementProduct(items, ['new', 'next'], [], 3, 'third')?.id, 'a');
});

test('draft pins and exclusions are not replacement candidates', () => {
  assert.equal(getHomepageReplacementProduct(items, ['c'], [], 3, 'new')?.id, 'b');
  assert.equal(getHomepageReplacementProduct(items, [], ['c'], 3, 'new'), undefined);
});

test('products displaced by an earlier draft pin are outside the current draft preview', () => {
  assert.equal(getHomepageReplacementProduct(items, ['new'], [], 3, 'c')?.id, 'b');
});

test('manual-only sections and a full set of pins never replace a manual product', () => {
  assert.equal(
    getHomepageReplacementProduct([item('a', 'PINNED')], ['a'], [], 3, 'new'),
    undefined,
  );
  assert.equal(getHomepageReplacementProduct(items, ['x', 'y', 'z'], [], 3, 'new'), undefined);
});

test('two pending additions mark the last two automatic products without increasing the saved total', () => {
  const draft = getHomepageDraftState(items, ['new', 'next'], [], 3);
  assert.equal(draft.total, 3);
  assert.equal(draft.manual, 2);
  assert.equal(draft.automatic, 1);
  assert.deepEqual(
    draft.replacedProducts.map(({ id }) => id),
    ['b', 'c'],
  );
});

test('undoing a pending addition restores the corresponding automatic slot', () => {
  const draft = getHomepageDraftState(items, ['new'], [], 3);
  assert.deepEqual(
    draft.replacedProducts.map(({ id }) => id),
    ['c'],
  );
  assert.deepEqual(getHomepageDraftState(items, [], [], 3).replacedProducts, []);
});

test('pinning an existing product or filling an available slot does not mark replacements', () => {
  assert.deepEqual(getHomepageDraftState(items, ['b'], [], 3).replacedProducts, []);
  const draft = getHomepageDraftState(items.slice(0, 2), ['new'], [], 3);
  assert.equal(draft.total, 3);
  assert.deepEqual(draft.replacedProducts, []);
});
