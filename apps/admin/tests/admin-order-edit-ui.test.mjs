import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const appDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../app');
const readAppFile = (...segments) => readFile(path.join(appDirectory, ...segments), 'utf8');

test('admin order edit route loads the edit adapter', async () => {
  const [route, editor] = await Promise.all([
    readAppFile('(dashboard)', 'orders', '[order_code]', 'edit', 'page.tsx'),
    readAppFile('features', 'orders', 'admin-editor', 'components', 'EditAdminOrderEditor.tsx'),
  ]);

  assert.match(route, /EditAdminOrderEditor/);
  assert.match(route, /orderCode=\{order_code\}/);
  assert.match(route, /generateMetadata/);
  assert.match(route, /title: `Edit \$\{order_code\}`/);
  assert.match(editor, /useAdminOrderForEdit/);
  assert.match(editor, /AdminOrderEditReasonCard/);
  assert.match(editor, /Are you sure you want to update this order\?/);
  assert.match(
    editor,
    /confirmText=\{editor\.isConfirming \? 'Updating order…' : 'Update order'\}/,
  );
});

test('edit controller previews impacts before transaction-safe update', async () => {
  const hook = await readAppFile(
    'features',
    'orders',
    'admin-editor',
    'hooks',
    'use-edit-admin-order-editor.ts',
  );

  assert.match(hook, /usePreviewAdminOrderEdit/);
  assert.match(hook, /previewMutation\.mutateAsync\(buildPayload\(\)\)/);
  assert.match(hook, /result\.changed_fields\.length/);
  assert.match(hook, /setIsConfirmationOpen\(true\)/);
  assert.match(hook, /updateMutation\.mutateAsync\(buildPayload\(\)\)/);
  assert.match(hook, /capability\.blocked_reason/);
  assert.match(hook, /submitLabel: 'Update order'/);
});

test('edit payload preserves order item ids and omits a blank optional audit reason', async () => {
  const mapper = await readAppFile('features', 'orders', 'admin-editor', 'utils', 'edit-order.ts');

  assert.match(mapper, /expected_updated_at: new Date\(order\.updated_at\)\.toISOString\(\)/);
  assert.match(mapper, /editReason\.trim\(\) \? \{ edit_reason: editReason\.trim\(\) \} : \{\}/);
  assert.match(mapper, /item\.order_item_id \? \{ order_item_id: item\.order_item_id \}/);
  assert.match(mapper, /createAdminOrderEditFieldGuard/);
});

test('order detail exposes Edit order and timeline renders all audit entry types', async () => {
  const [actions, activity, timeline] = await Promise.all([
    readAppFile('features', 'orders', 'detail', 'components', 'OrderDetailActionsMenu.tsx'),
    readAppFile('features', 'orders', 'detail', 'utils.ts'),
    readAppFile('features', 'orders', 'detail', 'components', 'OrderActivityTimeline.tsx'),
  ]);

  assert.match(actions, /Edit order/);
  assert.match(actions, /\/orders\/\$\{encodeURIComponent\(orderCode\)\}\/edit/);
  assert.match(actions, /target="_blank"/);
  assert.match(actions, /rel="noopener noreferrer"/);
  assert.match(activity, /orderEditHistoryEntrySchema/);
  assert.match(activity, /ORDER_ITEMS: 'Order items updated'/);
  assert.match(activity, /PAYMENT_RECONCILIATION: 'Payment reconciled'/);
  assert.match(activity, /key: `order-edit-\$\{entry\.id\}`/);
  assert.match(activity, /belongsToSameOrderEdit/);
  assert.match(activity, /impacts: impacts\.map/);
  assert.match(activity, /parseOrderItemSnapshots/);
  assert.match(activity, /itemIdentityByKey/);
  assert.match(activity, /itemIdentityByProductId/);
  assert.match(activity, /entry\.type === 'ORDER_ITEMS'/);
  assert.match(activity, /info: 'bg-sky-100 text-sky-500'/);
  assert.match(timeline, /View product changes/);
  assert.match(timeline, /ProductSnapshotList[\s\S]*label="Before"/);
  assert.match(timeline, /ProductSnapshotList\s+label="After"/);
  assert.match(timeline, /toggleActivityDetails/);
  assert.match(timeline, /aria-controls=\{`activity-details-\$\{activity\.key\}`\}/);
});
