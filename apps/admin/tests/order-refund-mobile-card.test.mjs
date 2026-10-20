import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const source = await readFile(
  new URL('../app/views/orders/OrderRefundListView.tsx', import.meta.url),
  'utf8',
);
const card = source.slice(
  source.indexOf('const renderMobileCard'),
  source.indexOf('\n  return (\n    <ListLayOut>'),
);

test('refund mobile cards use labelled details with formatted amounts and body timestamps', () => {
  assert.ok(card.includes('<article'), 'use the new mobile card layout');
  for (const label of [
    'Refund',
    'Order',
    'Invoice',
    'Amount',
    'Refund type',
    'Created',
    'Reason',
  ]) {
    assert.match(card, new RegExp(`<dt[^>]*>${label}</dt>`));
  }
  assert.match(card, /formatCurrency\(refund.refund_amount\)/);
  assert.match(card, /refundCreatedDateFormatter.format/);
  assert.match(card, /refund.refund_type === 'FULL' \? 'Full refund' : 'Partial refund'/);
  assert.match(card, /resolveOrderDisplayNumber\(refund.order\)/);
  assert.match(card, /resolveInvoiceNumber\(refund.order\?\.invoice_number\)/);
  assert.ok(card.indexOf('<time') < card.indexOf('</dl>'));
  assert.doesNotMatch(card, /truncate|line-clamp|shadow-sm|<RefundStatusBadge|<RefundTypeBadge/);
});

test('refund footer uses a dot status and preserves the Details action', () => {
  const footer = card.slice(card.indexOf('</dl>'));
  assert.match(footer, /refundStatusDotClasses\[refund.status\]/);
  assert.match(footer, /getRefundStatusLabel\(refund.status\)/);
  assert.match(footer, /variant="ghost"/);
  assert.match(footer, /Details/);
  assert.match(footer, /href=\{`\/order-refunds\/\$\{refund.order_refund_code\}`\}/);
  assert.doesNotMatch(footer, /<time/);
  assert.match(source, /<RefundStatusBadge status=\{refund.status\} \/>/);
});
