import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('collapsed timeline rows do not retain a minimum connector height', async () => {
  const source = await readFile(
    new URL('../app/features/orders/detail/components/OrderActivityTimeline.tsx', import.meta.url),
    'utf8',
  );
  assert.ok(
    !source.includes('h-full min-h-10'),
    'connector must not force blank space below collapsed details',
  );
  assert.match(source, /mt-1 min-h-0 w-px flex-1 bg-border/);
});

test('activity details and product changes slide both ways without removing their contents', async () => {
  const source = await readFile(
    new URL('../app/features/orders/detail/components/OrderActivityTimeline.tsx', import.meta.url),
    'utf8',
  );
  assert.ok(
    !source.includes("isDetailsExpanded ? 'block' : 'hidden'"),
    'do not toggle display for animated details',
  );
  assert.ok(
    !source.includes('{expandedActivityKeys.has(activity.key) ? ('),
    'keep product changes mounted while collapsing',
  );
  assert.equal((source.match(/transition-\[grid-template-rows,opacity\]/g) || []).length, 2);
  assert.equal((source.match(/grid-rows-\[0fr\]/g) || []).length, 2);
  assert.equal((source.match(/grid-rows-\[1fr\]/g) || []).length, 2);
  assert.match(source, /motion-reduce:transition-none/);
  assert.match(source, /aria-hidden=\{!isDetailsExpanded\}/);
  assert.match(source, /inert=\{!isDetailsExpanded\}/);
  assert.match(source, /aria-controls=\{`activity-products-\$\{activity.key\}`\}/);
  assert.match(source, /id=\{`activity-products-\$\{activity.key\}`\}/);
  assert.match(source, /min-h-0 overflow-hidden/);
  assert.match(source, /items=\{activity.itemChanges.before\}/);
  assert.match(source, /items=\{activity.itemChanges.after\}/);
});
