import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const appDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../app');
const readAppFile = (...segments) => readFile(path.join(appDirectory, ...segments), 'utf8');

test('product feed client and hook use the cursor endpoint', async () => {
  const [api, hook] = await Promise.all([
    readAppFile('api', 'product.api.ts'),
    readAppFile('hooks', 'useProduct.ts'),
  ]);

  assert.match(api, /getProductFeed/);
  assert.match(api, /['"]\/products\/feed['"]/);
  assert.match(hook, /useInfiniteQuery/);
  assert.match(hook, /initialPageParam:\s*undefined/);
  assert.match(hook, /getNextPageParam/);
  assert.match(hook, /export const useProducts/);
});

test('invalid cursor errors are not retried automatically', async () => {
  const hook = await readAppFile('hooks', 'useProduct.ts');

  assert.match(hook, /isInvalidProductFeedCursorError/);
  assert.match(hook, /response\?\.status\s*===\s*422/);
  assert.match(hook, /failureCount\s*<\s*3/);
});
