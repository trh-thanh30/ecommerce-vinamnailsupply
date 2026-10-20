import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const source = await readFile(
  new URL('../app/views/orders/OrderRefundDetailView.tsx', import.meta.url),
  'utf8',
);

test('refunded items title shows the number of refund lines with a zero fallback', () => {
  assert.ok(source.includes('Refunded Items ({refund.items?.length ?? 0})'));
  const header = source.slice(
    source.indexOf('<div className="flex min-w-0 flex-col gap-4 sm:gap-5">'),
    source.indexOf('<CardContent className="p-0">'),
  );
  assert.ok(header.includes('text-xl font-semibold uppercase tracking-tight'));
  assert.ok(header.includes('h-4 w-4 shrink-0 text-primary'));
  assert.ok(
    header.includes('text-left uppercase'),
    'mobile collapse button must explicitly preserve uppercase',
  );
});

test('customer and reason headers match the refunded items typography and icons', () => {
  const customer = source.slice(source.indexOf('<User'), source.indexOf('<SummaryRow'));
  assert.match(customer, /h-4 w-4 shrink-0 text-primary/);
  assert.ok(
    (source.match(/flex items-center gap-2 text-xl font-semibold uppercase tracking-tight/g) || [])
      .length >= 2,
  );
  assert.match(source, /<MessageSquare[^>]*className="h-4 w-4 shrink-0 text-primary"/);
  assert.ok((source.match(/border-b px-4 py-4 md:px-6 md:py-4/g) || []).length >= 2);
});

test('refund detail header uses plain statuses, labelled metadata and shared money formatting', () => {
  assert.ok(!source.includes('<RefundTypeBadge'), 'refund type should not stretch as a pill');
  assert.ok(!source.includes('<RefundStatusBadge'), 'refund status should be dot and text');
  assert.match(source, /getRefundStatusLabel\(refund.status\)/);
  assert.match(source, /refundStatusDotClasses\[refund.status\]/);
  assert.match(source, /formatCurrency\(refund.refund_amount\)/);
  assert.match(source, /refundDetailDateFormatter.format/);
  assert.doesNotMatch(source, /toFixed\(2\)|truncate text-2xl/);
});

test('refunded item cards use labelled flat rows and customer metadata stacks on mobile', () => {
  const mobile = source.slice(
    source.indexOf('id={refundedItemsContentId}'),
    source.indexOf('<div className="hidden max-h-[70dvh] overflow-auto md:block">'),
  );
  for (const label of ['Product name', 'SKU', 'Reason', 'Quantity', 'Amount', 'Inventory']) {
    assert.match(mobile, new RegExp(`<dt[^>]*>${label}</dt>`));
  }
  assert.doesNotMatch(mobile, /bg-muted\/40|tracking-widest|uppercase/);
  assert.match(mobile, /formatCurrency\(item.refund_amount\)/);
  assert.ok(
    mobile.includes('relative aspect-square w-full'),
    'mobile refund items need a full-width image',
  );
  assert.match(mobile, /src=\{item.order_item.image_url\}/);
  assert.match(mobile, /className="object-contain"/);
  assert.match(mobile, /<Package[^>]*aria-hidden="true"/);
  assert.match(source, /grid grid-cols-1 gap-1[^"\n]*sm:grid-cols-2/);
  assert.match(source, /\[overflow-wrap:anywhere\]/);
});

test('refunded items have independent bounded scrolling and mobile-only collapse', () => {
  assert.match(source, /const \[isItemsExpanded, setIsItemsExpanded\] = useState\(true\)/);
  assert.match(source, /aria-expanded=\{isItemsExpanded\}/);
  assert.match(source, /aria-controls=\{refundedItemsContentId\}/);
  assert.match(source, /inert=\{!isItemsExpanded\}/);
  assert.match(source, /grid-rows-\[0fr\]/);
  assert.match(source, /motion-reduce:transition-none md:hidden/);
  assert.match(source, /max-h-\[70dvh\] overflow-y-auto/);
  assert.match(source, /hidden max-h-\[70dvh\] overflow-auto md:block/);
  assert.match(source, /hidden items-center gap-2 px-6 py-4 md:flex/);
});

test('refund detail retains manual confirmation and Stripe retry guards and handlers', () => {
  assert.match(source, /refund.status === 'MANUAL_REVIEW'/);
  assert.match(source, /confirmRefund\(refund.id/);
  assert.match(source, /retryStripeRefund\(refund.order_refund_code/);
  assert.match(source, /disabled=\{isConfirming\}/);
  assert.match(source, /disabled=\{isRetryingStripe\}/);
  assert.match(source, /refund.status === 'PENDING' \|\| refund.status === 'FAILED'/);
});

test('desktop refunded items use the shared data table with compact product rows', () => {
  assert.match(source, /DataTable, type Column/);
  assert.match(source, /const refundedItemColumns: Column<OrderRefundItem>\[\]/);
  assert.match(source, /<DataTable/);
  assert.match(source, /columns=\{refundedItemColumns\}/);
  assert.match(source, /totalPages=\{0\}/);
  for (const header of [
    'Product',
    'SKU',
    'Quantity',
    'Amount',
    'Refund',
    'Fulfillment',
    'Inventory',
    'Reason',
  ]) {
    assert.ok(source.includes(`header: '${header}'`), `keep ${header} as its own column`);
  }
  assert.match(source, /src=\{item.order_item.image_url\}/);
  assert.doesNotMatch(source, /<table\b|bg-zinc-100\b|bg-emerald-50\b/);
});
