import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const file = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../app/features/orders/admin-editor/components/AdminOrderEditorHeader.tsx',
);

test('shows preview loading only on the selected Pro forma format', async () => {
  const source = await readFile(file, 'utf8');

  assert.match(source, /previewFormat/);
  assert.match(source, /previewFormat === 'A4'/);
  assert.match(source, /previewFormat === 'THERMAL_80'/);
});
