import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const apiFile = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../app/features/orders/api/order.api.ts',
);

test('Admin Order SDK exposes edit detail, preview, and update contracts', async () => {
  const source = await readFile(apiFile, 'utf8');

  assert.match(source, /export interface UpdateAdminOrderPayload/);
  assert.match(source, /getAdminOrderForEdit/);
  assert.match(source, /previewAdminOrderEdit/);
  assert.match(source, /\/edit-preview/);
  assert.match(source, /updateAdminOrder:\s*async/);
  assert.match(source, /http\.patch<\{ data: Order \}>/);
});
