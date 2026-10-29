import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const source = await readFile(
  new URL('../app/views/inventory/InventoryLogsView.tsx', import.meta.url),
  'utf8',
);
const card = source.slice(
  source.indexOf('const renderMobileCard'),
  source.indexOf('\n  return (\n    <ListLayOut>'),
);

test('combined inventory logs use labelled cards and retain sliding notes', () => {
  assert.ok(
    card.includes('overflow-hidden rounded-xl border border-border/70 bg-background'),
    'restore labelled card layout',
  );
  for (const label of ['Product name', 'Variant', 'Change', 'Before', 'After']) {
    assert.match(card, new RegExp(`<dt[^>]*>${label}</dt>`));
  }
  assert.match(card, /grid grid-cols-3 gap-3/);
  assert.match(card, /View note/);
  assert.match(card, /aria-expanded=\{isNoteOpen\}/);
  assert.match(card, /transition-\[grid-template-rows,opacity\]/);
  assert.match(card, /\{log.note\}/);
});

test('mobile actions use shared action badge in the footer beside store-local date and time', () => {
  assert.doesNotMatch(card, /actionStyle|dotClass/);
  assert.match(card, /<InventoryActionBadge action=\{log.action\}/);
  assert.match(card, /<InventoryActionBadge action=\{log.action\}/);
  assert.doesNotMatch(card, /getActionColor|rounded-full border|uppercase/);
  const footer = card.slice(card.lastIndexOf('border-t border-border/70'));
  assert.match(footer, /<InventoryActionBadge action=\{log.action\}/);
  assert.match(footer, /inventoryLogDateFormatter.format/);
  assert.match(source, /timeZone: STORE_TIME_ZONE/);
  assert.match(source, /features\/inventory\/components\/InventoryActionBadge/);
});
