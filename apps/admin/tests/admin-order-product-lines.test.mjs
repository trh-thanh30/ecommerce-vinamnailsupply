import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const appDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../app');
const readAppFile = (...segments) => readFile(path.join(appDirectory, ...segments), 'utf8');

test('admin order creation keeps duplicate products as independent lines', async () => {
  const form = await readAppFile(
    'features',
    'orders',
    'admin-create',
    'use-admin-order-create-form.ts',
  );

  assert.match(form, /const addAnotherLine = \(key: string\)/);
  assert.match(form, /catalog_unit_price: product\.unit_price/);
  assert.match(form, /unit_price: source\.catalog_unit_price/);
  assert.doesNotMatch(form, /const existingIndex = current\.findIndex/);
});

test('admin order line notes are validated and sent to the API', async () => {
  const [schema, utils, products] = await Promise.all([
    readAppFile('features', 'orders', 'admin-create', 'schema.ts'),
    readAppFile('features', 'orders', 'admin-create', 'utils.ts'),
    readAppFile(
      'features',
      'orders',
      'admin-create',
      'components',
      'AdminOrderProductsSection.tsx',
    ),
  ]);

  assert.match(schema, /line_note:[\s\S]*\.max\(500/);
  assert.match(utils, /line_note: item\.line_note\.trim\(\) \|\| undefined/);
  assert.match(products, /Add another line/);
  assert.match(products, /visible on the customer invoice/);
  assert.match(products, /errors\[`items\.\$\{index\}\.line_note`\]/);
});
