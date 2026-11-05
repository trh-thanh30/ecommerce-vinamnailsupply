import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const appDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../app');

test('wishlist confirmation follows the storefront dialog design system', async () => {
  const source = await readFile(
    path.join(appDirectory, 'components', 'wishlist', 'WishlistHeader.tsx'),
    'utf8',
  );

  assert.match(source, /border-primary-100 bg-primary-50\/60/);
  assert.match(source, /max-w-xl/);
  assert.match(source, /shadow-none/);
  assert.doesNotMatch(source, /shadow-primary-50/);
  assert.match(source, /titleClassName="[^"]*uppercase[^"]*text-primary-400/);
  assert.match(source, /cancelClassName="[^"]*rounded-none[^"]*border-primary-100/);
  assert.match(source, /confirmClassName="[^"]*rounded-none[^"]*bg-primary-400/);
  assert.doesNotMatch(source, /variant="destructive"/);
});
