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

test('admin order detail shows each line note on desktop and mobile', async () => {
  const orderItems = await readAppFile(
    'features',
    'orders',
    'detail',
    'components',
    'OrderItemsCard.tsx',
  );

  assert.match(orderItems, />\s*Note\s*</);
  assert.match(orderItems, />\s*Line note\s*</);
  assert.match(orderItems, /item\.line_note/);
  assert.match(orderItems, /aria-label="No line note"/);
  assert.match(orderItems, /px-2 py-4 align-middle/);
  assert.doesNotMatch(orderItems, /align-top/);
  assert.match(orderItems, /@repo\/ui\/tooltip/);
  assert.match(orderItems, /<TooltipTrigger asChild>/);
  assert.match(orderItems, /<TooltipContent[\s\S]*\{item\.name\}/);
  assert.match(orderItems, /min-w-\[760px\]/);
});

test('admin order list renders one date without a duplicate day line', async () => {
  const orderList = await readAppFile('views', 'orders', 'OrderListView.tsx');

  assert.match(orderList, /formatDate\(order\.created_at, \{ showTime: false \}\)/);
  assert.doesNotMatch(
    orderList,
    /formatDate\(order\.created_at, \{ showTime: true \}\)\.split\(' '\)\[1\]/,
  );
  assert.doesNotMatch(orderList, /formatDate\(order\.created_at, \{ showTime: true \}\)/);
});
