import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const appDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../app');

test('authenticated product details refresh public server pricing on mount', async () => {
  const productHook = await readFile(path.join(appDirectory, 'hooks', 'useProduct.ts'), 'utf8');

  assert.match(productHook, /tokenStore\.hasRefreshToken\(\)/);
  assert.match(productHook, /shouldRefreshPersonalizedPrice/);
  assert.match(
    productHook,
    /refetchOnMount:\s*shouldRefreshPersonalizedPrice\s*\?\s*['"]always['"]\s*:\s*false/,
  );
});
