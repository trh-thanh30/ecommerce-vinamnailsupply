import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const file = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../app/features/orders/admin-editor/components/AdminOrderEditorHeader.tsx',
);

test('shows one template-driven Pro forma preview action', async () => {
  const source = await readFile(file, 'utf8');

  assert.match(source, /Preview Pro forma/);
  assert.doesNotMatch(source, /previewFormat/);
  assert.doesNotMatch(source, /THERMAL_80/);
  assert.doesNotMatch(source, /Preview thermal invoice/);
});
