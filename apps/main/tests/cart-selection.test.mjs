import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const sourcePath = path.resolve(testDirectory, '../app/(shop)/store/cart-selection.ts');

async function loadCartSelectionModule() {
  const source = await readFile(sourcePath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ES2022,
      target: ts.ScriptTarget.ES2022,
    },
    fileName: sourcePath,
  }).outputText;
  const moduleUrl = `data:text/javascript;base64,${Buffer.from(transpiled).toString('base64')}`;
  return import(moduleUrl);
}

test('selects a newly added item when every existing cart item was selected', async () => {
  const { reconcileSelectionAfterCartItemAdded } = await loadCartSelectionModule();

  assert.deepEqual(reconcileSelectionAfterCartItemAdded(['item-1'], ['item-1'], 'item-2'), [
    'item-1',
    'item-2',
  ]);
});

test('preserves a partial selection when a new cart item is added', async () => {
  const { reconcileSelectionAfterCartItemAdded } = await loadCartSelectionModule();

  assert.deepEqual(
    reconcileSelectionAfterCartItemAdded(['item-1'], ['item-1', 'item-2'], 'item-3'),
    ['item-1'],
  );
});

test('does not duplicate an existing item id after its quantity is increased', async () => {
  const { reconcileSelectionAfterCartItemAdded } = await loadCartSelectionModule();

  assert.deepEqual(reconcileSelectionAfterCartItemAdded(['item-1'], ['item-1'], 'item-1'), [
    'item-1',
  ]);
});

test('selects the first item added to an empty cart', async () => {
  const { reconcileSelectionAfterCartItemAdded } = await loadCartSelectionModule();

  assert.deepEqual(reconcileSelectionAfterCartItemAdded([], [], 'item-1'), ['item-1']);
});

test('keeps the uninitialized select-all state intact', async () => {
  const { reconcileSelectionAfterCartItemAdded } = await loadCartSelectionModule();

  assert.equal(reconcileSelectionAfterCartItemAdded(null, [], 'item-1'), null);
});

test('does not report select all from duplicate selected ids', async () => {
  const { areAllCartItemsSelected } = await loadCartSelectionModule();

  assert.equal(areAllCartItemsSelected(['item-1', 'item-2'], ['item-1', 'item-1']), false);
  assert.equal(areAllCartItemsSelected(['item-1', 'item-2'], ['item-1', 'item-2']), true);
});
