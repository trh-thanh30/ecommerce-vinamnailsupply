import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const source = await readFile(
  new URL('../app/views/inventory/InventoryDetailView.tsx', import.meta.url),
  'utf8',
);

test('inventory detail constrains grid tracks and fits images and metadata on narrow screens', () => {
  assert.ok(
    source.includes('lg:grid-cols-[minmax(0,0.6fr)_minmax(0,1fr)]'),
    'only split columns when enough width is available',
  );
  assert.ok(
    source.includes('relative aspect-square w-full'),
    'image preview must size to its container',
  );
  assert.match(source, /className="object-contain"/);
  assert.doesNotMatch(source, /w-sm h-sm|DollarSign|toFixed\(2\)/);
  assert.match(source, /formatCurrency\(product.base_price\)/);
  assert.match(source, /\[overflow-wrap:anywhere\]/);
  assert.match(source, /grid grid-cols-1 gap-1[^"\n]*sm:grid-cols-2/);
});

test('detail history uses labelled mobile cards with sliding notes and shared footer badges', () => {
  assert.match(source, /space-y-3 p-3 md:hidden/);
  assert.match(source, /hidden[^"\n]*overflow-x-auto md:block/);
  assert.match(source, /grid grid-cols-3 gap-3/);
  assert.match(source, /aria-expanded=\{isNoteOpen\}/);
  assert.match(source, /aria-controls=\{`inventory-detail-note-\$\{log.id\}`\}/);
  assert.match(source, /grid-rows-\[0fr\]/);
  assert.match(source, /motion-reduce:transition-none/);
  assert.match(source, /<InventoryActionBadge action=\{log.action\}/);
  assert.match(source, /<InventoryActionBadge action=\{log.action\}/);
  assert.match(source, /inventoryDetailDateFormatter.format/);
  assert.match(source, /\{log.before_qty\}/);
  assert.match(source, /\{log.after_qty\}/);
  assert.match(source, /return item.quantity - item.reserved/);
});
