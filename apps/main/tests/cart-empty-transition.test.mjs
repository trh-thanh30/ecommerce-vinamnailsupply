import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const readAppFile = (...segments) =>
  readFile(path.resolve(testDirectory, '../app', ...segments), 'utf8');

test('cart transitions between populated and empty states without remounting through a skeleton', async () => {
  const source = await readAppFile('views', 'cart', 'CartView.tsx');

  assert.match(source, /AnimatePresence mode="wait" initial=\{false\}/);
  assert.match(source, /key="empty-cart"/);
  assert.match(source, /key="populated-cart"/);
  assert.match(source, /useReducedMotion/);
});
