import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const appDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../app');
const readAppFile = (...segments) => readFile(path.join(appDirectory, ...segments), 'utf8');

test('admin-created orders default to VNT and permit a different manual invoice prefix', async () => {
  const [schema, details] = await Promise.all([
    readAppFile('features', 'orders', 'admin-editor', 'model', 'schema.ts'),
    readAppFile('features', 'orders', 'admin-editor', 'components', 'AdminOrderDetailsSection.tsx'),
  ]);

  assert.doesNotMatch(schema, /expectedInvoicePrefix/);
  assert.match(details, /order code remains VNT/);
  assert.doesNotMatch(details, /payment_type === 'CASH'/);
});

test('invoice edit accepts a different prefix without changing the order code', async () => {
  const dialog = await readAppFile(
    'features',
    'orders',
    'components',
    'EditInvoiceNumberDialog.tsx',
  );

  assert.match(dialog, /order code\. Invoice documents will use/);
  assert.match(dialog, /invoice prefix can differ from order/);
  assert.match(dialog, /hasValidFormat/);
  assert.doesNotMatch(dialog, /hasExpectedPrefix|expectedInvoicePrefix/);
});
