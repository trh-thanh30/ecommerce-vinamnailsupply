import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const source = await readFile(
  new URL('../app/views/inventory/InventoryStockView.tsx', import.meta.url),
  'utf8',
);
const card = source.slice(
  source.indexOf('const renderMobileCard'),
  source.indexOf('\n  return (\n    <ListLayOut>'),
);

test('inventory mobile card uses the labelled full-image catalog layout', () => {
  assert.ok(card.includes('relative aspect-square w-full'), 'use a full-width square preview');
  assert.match(card, /className="object-contain"/);
  assert.match(card, /line-clamp-2/);
  for (const label of [
    'Product name',
    'Variant',
    'SKU',
    'Category',
    'Brand',
    'Quantity',
    'Available',
    'Reserved',
    'Threshold',
    'Updated',
  ]) {
    assert.match(card, new RegExp(`<dt[^>]*>${label}</dt>`));
  }
  assert.doesNotMatch(card, /object-cover|border-dashed|shadow-sm|tracking-\[0.18em\]/);
  assert.match(card, /grid grid-cols-2 gap-3/);
  assert.match(card, /inventoryUpdatedDateFormatter.format/);
});

test('inventory card preserves quantities, stock warnings and actions', () => {
  assert.match(card, /const available = item.quantity - item.reserved/);
  assert.match(card, /!item.is_tracking/);
  assert.match(card, /item.quantity <= 0/);
  assert.match(card, /item.quantity <= item.min_quantity/);
  for (const value of ['item.quantity', 'available', 'item.reserved', 'item.min_quantity']) {
    assert.ok(card.includes(`{${value}}`), `show ${value}`);
  }
  assert.match(card, /text-red-600/);
  assert.match(card, /text-amber-600/);
  assert.match(card, /mr-auto inline-flex/);
  assert.match(card, /<InventoryActionMenu item=\{item\} \/>/);
  assert.match(source, /<UpdateStockDialog/);
  assert.match(source, /<InventoryLogDialog/);
});
