import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const appDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../app');
const repositoryRoot = path.resolve(appDirectory, '../../..');
const readAppFile = (...segments) => readFile(path.join(appDirectory, ...segments), 'utf8');

test('permanent delete eligibility is limited to cancelled or effectively failed orders', async () => {
  const eligibility = await readAppFile('features', 'orders', 'utils', 'delete-order.ts');

  assert.match(eligibility, /orderStatus === 'CANCELLED' \|\| paymentStatus === 'FAILED'/);
});

test('order list and detail expose permanent delete only to admins with eligible orders', async () => {
  const [tableMenu, detailMenu, detailState] = await Promise.all([
    readAppFile('views', 'orders', 'components', 'OrderTableActionMenu.tsx'),
    readAppFile('features', 'orders', 'detail', 'components', 'OrderDetailActionsMenu.tsx'),
    readAppFile('features', 'orders', 'detail', 'use-order-detail-state.ts'),
  ]);

  assert.match(tableMenu, /user\?\.role === 'ADMIN'/);
  assert.match(tableMenu, /canPermanentlyDeleteOrder\(order\.status, paymentSummary\.status\)/);
  assert.match(detailMenu, /user\?\.role === 'ADMIN' && canDeletePermanently/);
  assert.match(detailState, /canPermanentlyDeleteOrder\(order\.status, paymentSummary\.status\)/);

  for (const menu of [tableMenu, detailMenu]) {
    assert.match(menu, /Delete permanently/);
    assert.match(menu, /variant="destructive"/);
    assert.match(menu, /isConfirming=/);
  }
});

test('permanent delete calls the admin endpoint and refreshes order caches', async () => {
  const [api, hooks] = await Promise.all([
    readAppFile('features', 'orders', 'api', 'order.api.ts'),
    readAppFile('features', 'orders', 'hooks', 'useOrders.ts'),
  ]);

  assert.match(api, /hardDelete:[\s\S]*http\.delete\(`\/order\/admin\/\$\{encodeURIComponent/);
  assert.match(hooks, /useHardDeleteAdminOrder/);
  assert.match(hooks, /removeQueries\(\{ queryKey: orderKeys\.detail\(orderCode\) \}\)/);
  assert.match(hooks, /invalidateQueries\(\{ queryKey: orderKeys\.lists\(\) \}\)/);
  assert.match(hooks, /invalidateQueries\(\{ queryKey: orderKeys\.stats\(\) \}\)/);
});

test('delete confirmation explains irreversibility and order-number reuse', async () => {
  const confirmation = await readAppFile(
    'features',
    'orders',
    'components',
    'OrderPermanentDeleteConfirmContent.tsx',
  );
  const confirmDialog = await readFile(
    path.join(repositoryRoot, 'packages', 'ui', 'src', 'confirm-dialog.tsx'),
    'utf8',
  );

  assert.match(confirmation, /This action cannot be undone/);
  assert.match(confirmation, /order number can then be allocated to a future order/);
  assert.match(confirmDialog, /isConfirming\?: boolean/);
  assert.match(confirmDialog, /disabled=\{isConfirming\}/);
  assert.match(confirmDialog, /typeof description === 'string'/);
  assert.match(confirmDialog, /<AlertDialogDescription asChild>/);
  assert.match(confirmDialog, /<div>\{description\}<\/div>/);
});
