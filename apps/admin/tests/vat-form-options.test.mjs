import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('VAT checkbox options stay flat without nested borders or padded boxes', async () => {
  const source = await readFile(
    new URL('../app/views/settings/VatCategoryFormView.tsx', import.meta.url),
    'utf8',
  );
  assert.ok(source.includes('grid gap-4 md:grid-cols-2'));
  assert.ok(!source.includes('grid gap-3 rounded-md border bg-muted/20 p-4'));
  assert.equal((source.match(/label className="flex items-start gap-3 py-1"/g) || []).length, 2);
  assert.match(source, /name="is_active"/);
  assert.match(source, /name="is_default"/);
});
