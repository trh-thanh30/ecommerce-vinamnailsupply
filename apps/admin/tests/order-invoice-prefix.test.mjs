import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const appDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../app');
const readAppFile = (...segments) => readFile(path.join(appDirectory, ...segments), 'utf8');

test('admin order creation validates invoice prefix from fulfillment and payment type', async () => {
  const schema = await readAppFile('features', 'orders', 'admin-editor', 'model', 'schema.ts');

  assert.match(schema, /value\.fulfillment_method === 'PICKUP'/);
  assert.match(schema, /value\.payment\.type === 'CASH' \? 'INV' : 'ORD'/);
  assert.match(schema, /Invoice number must start with \$\{expectedInvoicePrefix\}/);
});

test('invoice edit communicates and enforces the order code prefix', async () => {
  const dialog = await readAppFile(
    'features',
    'orders',
    'components',
    'EditInvoiceNumberDialog.tsx',
  );

  assert.match(dialog, /order\.order_code[\s\S]*startsWith\('INV'\)/);
  assert.match(dialog, /normalizedNumber\.startsWith\(expectedInvoicePrefix\)/);
  assert.match(dialog, /Invoice number must start with \{expectedInvoicePrefix\}/);
});
