import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('admin catalog search opens a modal dialog as soon as the input receives focus', async () => {
  const navbar = await readFile(path.join(appRoot, 'app/components/layout/navbar.tsx'), 'utf8');

  assert.match(navbar, /from '@repo\/ui\/dialog'/);
  assert.match(navbar, /<Dialog open=\{isSearchOpen\} onOpenChange=\{setIsSearchOpen\}>/);
  assert.match(navbar, /<DialogContent/);
  assert.match(navbar, /onFocus=\{\(\) => setIsSearchOpen\(true\)\}/);
  assert.match(navbar, /Start typing to search products, orders, customers, and more\./);
  assert.doesNotMatch(navbar, /<Popover/);
});
