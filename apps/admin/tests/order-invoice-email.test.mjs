import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const appDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../app');
const readAppFile = (...segments) => readFile(path.join(appDirectory, ...segments), 'utf8');

test('invoice preview and settings do not expose payment status', async () => {
  const [invoicePreview, invoiceSettings] = await Promise.all([
    readAppFile('features', 'orders', 'components', 'OrderInvoice.tsx'),
    readAppFile('views', 'settings', 'components', 'InvoiceSettingForm.tsx'),
  ]);

  assert.doesNotMatch(invoicePreview, /Payment status/);
  assert.doesNotMatch(invoiceSettings, /Show payment status/);
  assert.match(invoiceSettings, /values\.template_key === 'receipt' \? 320 : 800/);
});

test('invoice actions require confirmation and stay visible while work is pending', async () => {
  const [detailActions, tableActions] = await Promise.all([
    readAppFile('features', 'orders', 'detail', 'components', 'OrderDetailActionsMenu.tsx'),
    readAppFile('views', 'orders', 'components', 'OrderTableActionMenu.tsx'),
  ]);

  for (const actions of [detailActions, tableActions]) {
    assert.match(actions, /<ConfirmDialog/);
    assert.match(actions, /hasQueuedInvoiceEmail \? 'Resend invoice' : 'Send invoice'/);
    assert.match(actions, /disabled=\{Boolean\(invoiceEmailBlockedReason\) \|\| isBusy\}/);
  }

  assert.match(detailActions, /const isBusy =[\s\S]*isSendingInvoiceEmail/);
  assert.match(tableActions, /const isBusy = isPrintingInvoice \|\| sendInvoiceEmail\.isPending/);
});

test('invoice actions expose one template-driven print choice', async () => {
  const [detailActions, tableActions] = await Promise.all([
    readAppFile('features', 'orders', 'detail', 'components', 'OrderDetailActionsMenu.tsx'),
    readAppFile('views', 'orders', 'components', 'OrderTableActionMenu.tsx'),
  ]);

  for (const actions of [detailActions, tableActions]) {
    assert.match(actions, /Print invoice/i);
    assert.doesNotMatch(actions, /THERMAL_80/);
    assert.doesNotMatch(actions, /Thermal 80mm/);
    assert.doesNotMatch(actions, /printingFormat/);
  }
});

test('send versus resend follows the current invoice and activity reports queue state', async () => {
  const [detailState, detailUtils] = await Promise.all([
    readAppFile('features', 'orders', 'detail', 'use-order-detail-state.ts'),
    readAppFile('features', 'orders', 'detail', 'utils.ts'),
  ]);

  assert.match(detailState, /hasQueuedCurrentInvoiceEmail\(order\)/);
  assert.match(detailState, /hasActiveCurrentInvoiceEmail\(order\)/);
  assert.match(detailState, /Invoice email is already queued/);
  assert.match(
    detailUtils,
    /isInvoiceEmailQueuedForNumber\(getInvoiceEmailMetadata\(order\), order\.invoice_number\)/,
  );
  assert.match(detailUtils, /'Invoice email queued'/);
  assert.match(detailUtils, /title: 'Invoice email sent'/);
  assert.match(detailUtils, /title: 'Invoice email failed'/);
  assert.match(detailUtils, /title: 'Invoice requires resend'/);
  assert.match(detailUtils, /order\.metadata\?\.editHistory/);
  assert.match(detailUtils, /Invoice correction required/);
  assert.match(detailUtils, /Invoice delivery status pending verification/);
  assert.doesNotMatch(detailUtils, /Invoice email have been sent/);
});

test('successful invoice send refreshes detail metadata and order lists', async () => {
  const hooks = await readAppFile('features', 'orders', 'hooks', 'useOrders.ts');

  assert.match(
    hooks,
    /useSendOrderInvoiceEmail[\s\S]*setQueryData<Order \| undefined>[\s\S]*metadata: result\.metadata/,
  );
  assert.match(
    hooks,
    /useSendOrderInvoiceEmail[\s\S]*invalidateQueries\(\{ queryKey: orderKeys\.lists\(\) \}\)/,
  );
  assert.match(hooks, /useSendOrderInvoiceEmail[\s\S]*onSettled:/);
  assert.match(hooks, /refetchInterval:[\s\S]*shouldPollInvoiceEmail/);
});

test('order status actions preserve backend business error messages', async () => {
  const actions = await readAppFile('features', 'orders', 'detail', 'use-order-detail-actions.ts');
  const statusHandler = actions.slice(
    actions.indexOf('const handleStatusChange'),
    actions.indexOf('const handlePaymentStatusChange'),
  );

  assert.match(statusHandler, /catch \(error\)[\s\S]*error instanceof ApiError \? error\.message/);
});

test('order refund creation preserves backend business error messages', async () => {
  const refundForm = await readAppFile('views', 'orders', 'OrderRefundFormView.tsx');
  const submitHandler = refundForm.slice(
    refundForm.indexOf('const handleSubmit'),
    refundForm.indexOf('return (', refundForm.indexOf('const handleSubmit')),
  );

  assert.match(submitHandler, /catch \(error\)/);
  assert.match(submitHandler, /error instanceof ApiError \? error\.message/);
  assert.match(submitHandler, /: 'Failed to create order refund'/);
});

test('order detail keeps cancellation and refund as separate actions', async () => {
  const [state, menu, refundForm, utils] = await Promise.all([
    readAppFile('features', 'orders', 'detail', 'use-order-detail-state.ts'),
    readAppFile('features', 'orders', 'detail', 'components', 'OrderDetailActionsMenu.tsx'),
    readAppFile('views', 'orders', 'OrderRefundFormView.tsx'),
    readAppFile('features', 'orders', 'detail', 'utils.ts'),
  ]);

  assert.doesNotMatch(state, /paymentSummary\.paidAmount === 0/);
  assert.match(state, /order-refunds\/create\?order_code=/);
  assert.match(utils, /\['CONFIRMED', 'PROCESSING', 'CANCELLED'\]/);
  assert.match(menu, /paid Confirmed, Processing, or Cancelled orders/);
  assert.match(menu, /Refund order/);
  assert.doesNotMatch(menu, /Cancel &amp; refund/);
  assert.doesNotMatch(refundForm, /modeParam/);
});

test('cancelled order can restore the status recorded before cancellation', async () => {
  const [state, menu, view, utils] = await Promise.all([
    readAppFile('features', 'orders', 'detail', 'use-order-detail-state.ts'),
    readAppFile('features', 'orders', 'detail', 'components', 'OrderDetailActionsMenu.tsx'),
    readAppFile('views', 'orders', 'OrderDetailView.tsx'),
    readAppFile('features', 'orders', 'detail', 'utils.ts'),
  ]);

  assert.match(utils, /getCancellationRestoreStatus/);
  assert.match(utils, /return parsed\.success \? parsed\.data\.previousStatus : undefined/);
  assert.match(state, /cancellationRestoreStatus =[\s\S]*getCancellationRestoreStatus\(order\)/);
  assert.match(state, /order\.refund_status !== 'REFUNDED'/);
  assert.match(menu, /Undo cancellation/);
  assert.match(state, /Previous order status is unavailable/);
  assert.match(menu, /Payment and refund information will not be changed/);
  assert.match(view, /onRestoreOrder=\{actions\.handleStatusChange\}/);
});
