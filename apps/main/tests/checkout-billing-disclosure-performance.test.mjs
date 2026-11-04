import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const billingFormPath = 'app/components/checkout/BillingForm.tsx';

test('billing disclosure uses a bounded grid animation without overlapping scroll animations', async () => {
  const source = await readFile(billingFormPath, 'utf8');

  assert.match(source, /aria-expanded=\{isOpen\}/);
  assert.match(source, /aria-controls="billing-details-content"/);
  assert.match(source, /grid-rows-\[0fr\]/);
  assert.match(source, /grid-rows-\[1fr\]/);
  assert.match(source, /transition-\[grid-template-rows,opacity\]/);
  assert.match(source, /duration-300/);
  assert.match(source, /min-h-0 overflow-hidden/);
  assert.doesNotMatch(source, /max-h-(?:0|500)/);
  assert.doesNotMatch(source, /\shidden=\{!isOpen\}/);
  assert.doesNotMatch(source, /setTimeout\(/);
  assert.doesNotMatch(source, /scrollToRef/);
});

test('billing disclosure chevron visibly rotates with the disclosure state', async () => {
  const source = await readFile(billingFormPath, 'utf8');

  assert.match(source, /transition-transform duration-300/);
  assert.match(source, /transform-gpu/);
  assert.match(source, /rotate-180 text-primary-500/);
  assert.match(source, /rotate-0 text-primary-400/);
});

test('different shipping address disclosure uses the same bounded grid strategy', async () => {
  const source = await readFile(billingFormPath, 'utf8');

  assert.match(source, /shipToDifferent\s*\? 'grid-rows-\[1fr\] opacity-100'/);
  assert.match(source, /shipToDifferent \? undefined : true/);
  assert.doesNotMatch(source, /transition-all duration-700/);
});
