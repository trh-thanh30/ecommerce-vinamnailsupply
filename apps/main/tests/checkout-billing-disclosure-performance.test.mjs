import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const billingFormPath = 'app/components/checkout/BillingForm.tsx';

test('different shipping address disclosure uses the same bounded grid strategy', async () => {
  const source = await readFile(billingFormPath, 'utf8');

  assert.match(source, /shipToDifferent\s*\? 'grid-rows-\[1fr\] opacity-100'/);
  assert.match(source, /shipToDifferent \? undefined : true/);
  assert.doesNotMatch(source, /transition-all duration-700/);
});
