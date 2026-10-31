import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const appDirectory = path.resolve(testDirectory, '..');

test('storefront notifications appear at the bottom-right', async () => {
  const providers = await readFile(path.join(appDirectory, 'app', 'providers.tsx'), 'utf8');

  assert.match(providers, /<Toaster[\s\S]*position="bottom-right"/);
  assert.doesNotMatch(providers, /position="top-right"/);
});
