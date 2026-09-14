import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const appDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../app');
const readAppFile = (...segments) => readFile(path.join(appDirectory, ...segments), 'utf8');

test('admin order creation replaces the former INV prefix with VNT', async () => {
  const [schema, details] = await Promise.all([
    readAppFile('features', 'orders', 'admin-editor', 'model', 'schema.ts'),
    readAppFile('features', 'orders', 'admin-editor', 'components', 'AdminOrderDetailsSection.tsx'),
  ]);

  assert.match(schema, /value\.payment\.type === 'CASH' \? 'VNT' : 'ORD'/);
  assert.match(schema, /Invoice number must start with \$\{expectedInvoicePrefix\}/);
  assert.match(details, /controller\.form\.payment_type === 'CASH'[\s\S]*\? 'VNT'[\s\S]*: 'ORD'/);
});

test('invoice edit communicates and enforces the order code prefix', async () => {
  const dialog = await readAppFile(
    'features',
    'orders',
    'components',
    'EditInvoiceNumberDialog.tsx',
  );

  assert.match(dialog, /normalizedOrderCode[\s\S]*startsWith\('VNT'\)/);
  assert.match(dialog, /normalizedOrderCode[\s\S]*startsWith\('INV'\)/);
  assert.match(dialog, /normalizedNumber\.startsWith\(expectedInvoicePrefix\)/);
  assert.match(dialog, /Invoice number must start with \{expectedInvoicePrefix\}/);
});
