import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const appDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../app');

test('order stats default to four cards and allow all cards to be selected', async () => {
  const component = await readFile(
    path.join(appDirectory, 'features', 'orders', 'components', 'OrderStats.tsx'),
    'utf8',
  );

  assert.match(
    component,
    /DEFAULT_VISIBLE_STATS:[^=]+= \['total', 'revenue', 'pending', 'processing'\]/,
  );
  assert.match(component, /admin:orders:visible-stats/);
  assert.doesNotMatch(component, /MAX_VISIBLE_STATS/);
  assert.doesNotMatch(component, /selectionLimitReached/);
  assert.match(component, /Customize stats/);
  assert.match(component, /Reset to default/);
});
