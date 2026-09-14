import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const appDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../app');
const repositoryRoot = path.resolve(appDirectory, '../../..');
const readAppFile = (...segments) => readFile(path.join(appDirectory, ...segments), 'utf8');

test('order list exposes ORD, VNT and legacy INV filters through the API query state', async () => {
  const [toolbar, orderList, sharedOrderTypes] = await Promise.all([
    readAppFile('views', 'orders', 'components', 'OrderTableToolbar.tsx'),
    readAppFile('views', 'orders', 'OrderListView.tsx'),
    readFile(path.join(repositoryRoot, 'packages', 'shared', 'src', 'types', 'order.ts'), 'utf8'),
  ]);

  assert.match(sharedOrderTypes, /orderCodePrefix\?: OrderCodePrefix/);
  assert.match(toolbar, /value="ORD"/);
  assert.match(toolbar, /value="VNT"/);
  assert.match(toolbar, /value="INV"/);
  assert.match(toolbar, /onOrderCodePrefixChange/);
  assert.match(orderList, /orderCodePrefix=\{filters\.orderCodePrefix as string\}/);
  assert.match(orderList, /updateFilters\(\{ orderCodePrefix \}\)/);
});

test('order search and filters render as separate toolbar rows', async () => {
  const [dataTableCard, orderList] = await Promise.all([
    readAppFile('components', 'data-table', 'data-table-card.tsx'),
    readAppFile('views', 'orders', 'OrderListView.tsx'),
  ]);

  assert.match(dataTableCard, /filterBar\?: React\.ReactNode/);
  assert.match(dataTableCard, /border-t pt-3/);
  assert.match(orderList, /sortSelect=\{[\s\S]*<OrderSortControl/);
  assert.match(orderList, /filterBar=\{[\s\S]*<OrderTableToolbar/);
  assert.match(orderList, /Search order, invoice, customer or phone/);
  assert.match(
    orderList,
    /<OrderSortControl[\s\S]*dateRange=\{dateRange\}[\s\S]*onDateRangeChange=\{setDateRange\}/,
  );
});
