import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const readAppFile = (...segments) =>
  readFile(path.resolve(testDirectory, '../app', ...segments), 'utf8');

test('cart mutations wait for the active cart query to refresh', async () => {
  const source = await readAppFile('hooks', 'useCart.ts');

  assert.match(source, /onSuccess:\s*async\s*\(data\)\s*=>/);
  assert.match(source, /await queryClient\.invalidateQueries\(\{ queryKey: \['cart'\] \}\)/);
});

test('login waits for the merged cart to refresh before redirecting', async () => {
  const source = await readAppFile('hooks', 'useAuth.ts');

  assert.match(
    source,
    /await cartApi\.mergeCart\(\);[\s\S]*?await queryClient\.invalidateQueries\(\{ queryKey: \['cart'\] \}\)/,
  );
});

test('an empty cached cart stays in loading state while it is being refetched', async () => {
  const source = await readAppFile('hooks', 'useCart.ts');

  assert.match(source, /isFetching/);
  assert.match(source, /isRefreshingEmptyCart/);
  assert.match(source, /isCartLoading\s*=\s*isLoading \|\| isRefreshingEmptyCart/);
  assert.match(source, /isLoading:\s*isCartLoading/);
});
