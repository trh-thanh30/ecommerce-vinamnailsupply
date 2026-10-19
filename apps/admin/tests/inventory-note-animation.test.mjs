import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('inventory notes slide open and closed with accessible controlled triggers', async () => {
  const source = await readFile(
    new URL('../app/views/inventory/InventoryLogsView.tsx', import.meta.url),
    'utf8',
  );
  assert.ok(source.includes('aria-expanded={isNoteOpen}'), 'expose the current expanded state');
  assert.match(source, /aria-controls=\{`inventory-note-\$\{log.id\}`\}/);
  assert.match(source, /id=\{`inventory-note-\$\{log.id\}`\}/);
  assert.match(source, /\[log.id\]: !previous\[log.id\]/);
  assert.match(source, /grid-rows-\[1fr\]/);
  assert.match(source, /grid-rows-\[0fr\]/);
  assert.match(source, /transition-\[grid-template-rows,opacity\]/);
  assert.match(source, /motion-reduce:transition-none/);
  assert.match(source, /aria-hidden=\{!isNoteOpen\}/);
  assert.match(source, /min-h-0 overflow-hidden/);
  assert.doesNotMatch(source, /<details|<summary/);
});
