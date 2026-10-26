import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('update stock dialog separates its header and footer from the form', async () => {
  const source = await readFile(
    new URL('../app/views/inventory/InventoryStockView.tsx', import.meta.url),
    'utf8',
  );
  const dialog = source.slice(
    source.indexOf('function UpdateStockDialog'),
    source.indexOf('function InventoryLogDialog'),
  );
  assert.ok(dialog.includes('flex h-dvh max-h-dvh w-screen max-w-none flex-col gap-0'));
  assert.ok(dialog.includes('sm:h-auto sm:max-h-[90vh]'));
  assert.ok(
    dialog.includes(
      'DialogHeader className="-mx-4 shrink-0 border-b border-border/70 px-4 pb-4 sm:-mx-6 sm:px-6"',
    ),
  );
  assert.ok(dialog.includes('grid min-h-0 flex-1 content-start gap-4 overflow-y-auto'));
  assert.ok(dialog.includes('-mx-4 grid'), 'extend the scroll viewport beyond the controls');
  assert.ok(
    dialog.includes('overflow-y-auto px-4 py-4 sm:-mx-6 sm:px-6'),
    'leave room for focus rings without shifting controls',
  );
  assert.ok(
    dialog.includes(
      'DialogFooter className="-mx-4 shrink-0 flex-col-reverse gap-2 border-t border-border/70 px-4 pt-4 sm:-mx-6 sm:flex-row sm:px-6"',
    ),
  );
});

test('inventory history dialog uses flat stock values, sliding notes and shared footer badges', async () => {
  const source = await readFile(
    new URL('../app/views/inventory/InventoryStockView.tsx', import.meta.url),
    'utf8',
  );
  const dialog = source.slice(
    source.indexOf('function InventoryLogDialog'),
    source.indexOf('// ─── Inventory Action Menu'),
  );
  const mobile = dialog.slice(
    dialog.indexOf('<div className="space-y-3 md:hidden">'),
    dialog.indexOf('<div className="hidden rounded-md border md:block">'),
  );
  assert.ok(
    dialog.includes(
      'DialogHeader className="-mx-4 shrink-0 border-b border-border/70 px-4 pb-4 sm:-mx-6 sm:px-6"',
    ),
  );
  assert.ok(
    dialog.includes(
      'DialogFooter className="-mx-4 shrink-0 flex-col-reverse gap-2 border-t border-border/70 px-4 pt-4 sm:-mx-6 sm:flex-row sm:px-6"',
    ),
  );
  assert.ok(mobile.includes('grid grid-cols-3 gap-3'), 'show Change, Before and After together');
  assert.doesNotMatch(mobile, /border-dashed|shadow-sm|bg-muted\/40|getActionColor/);
  assert.match(mobile, /\{log.before_qty\}/);
  assert.match(mobile, /\{log.after_qty\}/);
  assert.match(mobile, /aria-expanded=\{isNoteOpen\}/);
  assert.match(mobile, /grid-rows-\[0fr\]/);
  assert.match(mobile, /grid-rows-\[1fr\]/);
  assert.match(mobile, /motion-reduce:transition-none/);
  assert.match(mobile, /<InventoryActionBadge action=\{log.action\}/);
  assert.match(mobile, /<InventoryActionBadge action=\{log.action\}/);
  assert.match(mobile, /inventoryHistoryDateFormatter.format/);
  assert.match(mobile, /border-t border-border\/70 px-3 py-3/);
  assert.match(dialog, /<NativeTable/);
});
