import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const source = await readFile(
  new URL('../app/views/orders/OrderListView.tsx', import.meta.url),
  'utf8',
);
const card = source.slice(
  source.indexOf('const renderMobileCard'),
  source.indexOf('\n  return (\n    <ListLayOut>'),
);

test('mobile orders use labelled flat cards without truncating invoice or customer details', () => {
  assert.ok(card.includes('<article'), 'use the new catalog card container');
  for (const label of [
    'Order',
    'Invoice',
    'Customer',
    'Phone',
    'Total',
    'Items',
    'Payment status',
    'Payment method',
    'Created',
  ]) {
    assert.match(card, new RegExp(`<dt[^>]*>${label}</dt>`));
  }
  assert.doesNotMatch(card, /truncate|border-dashed|bg-muted\/40|shadow-sm|capitalize/);
  assert.match(card, /formatCurrency\(order.total_amount\)/);
  assert.match(card, /\[overflow-wrap:anywhere\]/);
  assert.match(card, /orderCreatedDateFormatter.format/);
  assert.ok(card.indexOf('<time') < card.indexOf('</dl>'), 'created date belongs in the body');
  assert.doesNotMatch(card.slice(card.indexOf('</dl>')), /<time/);
});

test('mobile orders retain payment summaries, shared labels, item counts and order actions', () => {
  assert.match(card, /summarizePayments\(order.payments \?\? \[\], order.total_amount\)/);
  assert.match(card, /getPaymentStatusLabel\(paymentSummary.status\)/);
  assert.match(card, /getPaymentMethodLabel\(paymentSummary.method\)/);
  assert.match(card, /statusConfig\[order.status\]/);
  assert.match(card, /orderStatus.label/);
  assert.match(card, /order.items\?\.length \|\| 0/);
  assert.match(card, /<OrderTableActionMenu order=\{order\} \/>/);
  assert.doesNotMatch(card, /<OrderStatusBadge|<PaymentStatusBadge|<PaymentMethodBadge/);
  assert.match(source, /<OrderStatusBadge status=\{order.status\}/);
});
