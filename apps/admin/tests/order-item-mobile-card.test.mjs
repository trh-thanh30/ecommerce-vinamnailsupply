import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const source = await readFile(
  new URL('../app/features/orders/detail/components/OrderItemsCard.tsx', import.meta.url),
  'utf8',
);
const card = source.slice(
  source.indexOf('function OrderItemMobileCard'),
  source.indexOf('export function OrderItemsCard'),
);

test('order items header uses the card background with only a divider', () => {
  assert.ok(source.includes('<CardHeader className="border-b p-0 md:p-0">'));
  assert.ok(
    source.includes('text-left uppercase'),
    'mobile collapse button must explicitly preserve uppercase',
  );
});

test('order items section collapses smoothly from the header and starts expanded', () => {
  const section = source.slice(source.indexOf('export function OrderItemsCard'));
  assert.match(section, /useState\(true\)/);
  assert.match(section, /aria-expanded=\{isExpanded\}/);
  assert.match(section, /aria-controls=\{contentId\}/);
  assert.match(section, /id=\{contentId\}/);
  assert.match(section, /inert=\{!isExpanded\}/);
  assert.match(section, /grid-rows-\[0fr\]/);
  assert.match(section, /grid-rows-\[1fr\]/);
  assert.match(section, /transition-\[grid-template-rows,opacity\]/);
  assert.match(section, /motion-reduce:transition-none/);
  assert.match(section, /Order Items \(\{items.length\}\)/);
});

test('section collapse is mobile-only and the desktop table stays outside the inert panel', () => {
  const section = source.slice(source.indexOf('export function OrderItemsCard'));
  assert.match(section, /md:hidden"/);
  assert.match(section, /hidden items-center gap-2 px-6 py-4 md:flex/);
  assert.match(section, /motion-reduce:transition-none md:hidden/);
  assert.match(
    section,
    /<CardContent className="hidden max-h-\[70dvh\] overflow-auto p-0 md:block">/,
  );
  const desktop = section.slice(
    section.indexOf('<CardContent className="hidden max-h-[70dvh] overflow-auto p-0 md:block">'),
  );
  assert.match(desktop, /<NativeTable/);
  assert.doesNotMatch(desktop, /inert=|isExpanded/);
});

test('fulfillment is explicitly labelled and item lists scroll independently below the header', () => {
  assert.match(source, /PENDING: 'Pending'/);
  assert.match(card, /Fulfillment: \{fulfillmentStatusLabels\[item.fulfillment_status\]\}/);
  assert.ok(source.includes('<CardContent className="max-h-[70dvh] overflow-y-auto p-0">'));
  assert.ok(source.indexOf('</CardHeader>') < source.indexOf('max-h-[70dvh]'));
  assert.match(source, /hidden max-h-\[70dvh\] overflow-auto p-0 md:block/);
});

test('order items use full-width images, labelled details and flat price columns on mobile', () => {
  assert.ok(card.includes('relative aspect-square w-full'), 'image must fill the card width');
  assert.match(card, /className="object-contain"/);
  for (const label of ['Product name', 'SKU', 'Attributes', 'Price', 'Qty', 'Total', 'Line note']) {
    assert.match(card, new RegExp(`<dt[^>]*>${label}</dt>`));
  }
  assert.match(card, /grid grid-cols-3 gap-3/);
  assert.match(card, /formatCurrency\(item.unit_price\)/);
  assert.match(card, /formatCurrency\(item.total_price\)/);
  assert.doesNotMatch(card, /toFixed|bg-muted\/40|shadow-sm/);
  assert.match(card, /Object.entries\(item.attributes\)/);
});

test('order item line notes slide and fulfillment and refunds remain visible in the footer', () => {
  assert.match(card, /View note/);
  assert.match(card, /aria-expanded=\{isNoteOpen\}/);
  assert.match(card, /aria-controls=\{noteId\}/);
  assert.match(card, /id=\{noteId\}/);
  assert.match(card, /grid-rows-\[0fr\]/);
  assert.match(card, /grid-rows-\[1fr\]/);
  assert.match(card, /motion-reduce:transition-none/);
  assert.match(card, /\{item.line_note\}/);
  const footer = card.slice(card.indexOf('border-t border-border/70'));
  assert.match(footer, /item.fulfillment_status/);
  assert.match(footer, /item.refund_status !== 'NONE'/);
  assert.match(footer, /item.refunded_qty/);
  assert.match(footer, /fulfillmentVariant/);
  assert.doesNotMatch(footer, /uppercase|bg-zinc-100\b|bg-emerald-50\b|bg-rose-50\b/);
});
