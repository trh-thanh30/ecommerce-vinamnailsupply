import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('shipping policy preview has no dark top strip and uses neutral enabled checkmarks', async () => {
  const source = await readFile(
    new URL('../app/views/shipping-fees/ShippingSettingFormView.tsx', import.meta.url),
    'utf8',
  );
  assert.ok(!source.includes('<div className="h-1 bg-primary" />'));
  const previewRow = source.slice(source.indexOf('function PreviewRow'));
  assert.ok(previewRow.includes('mt-0.5 h-4 w-4 shrink-0 text-foreground'));
  assert.ok(!previewRow.includes('text-emerald-600'));
  assert.ok(previewRow.includes('text-muted-foreground'));
});

test('shipping policy section icons have no background box', async () => {
  const source = await readFile(
    new URL('../app/views/shipping-fees/ShippingSettingFormView.tsx', import.meta.url),
    'utf8',
  );
  const section = source.slice(
    source.indexOf('function PolicyCard'),
    source.indexOf('function Field'),
  );
  assert.ok(!section.includes('bg-primary/10'));
  assert.ok(!section.includes('h-9 w-9'));
  assert.ok(section.includes('mt-0.5 shrink-0 text-foreground'));
});

const readComponent = (name) =>
  readFile(
    new URL(`../app/features/shipping-fees/components/${name}.tsx`, import.meta.url),
    'utf8',
  );

test('shipping settings history mobile cards use flat labels and status footer without losing actions', async () => {
  const source = await readComponent('ShippingSettingsPanel');
  const mobile = source.slice(
    source.indexOf('{/* Mobile card view */}'),
    source.indexOf('{/* Desktop table view */}'),
  );
  assert.ok(mobile.includes('<article'));
  assert.doesNotMatch(mobile, /<Badge|shadow-sm|bg-muted\/20|truncate/);
  assert.match(mobile, /formatCurrency\(setting.regular_shipping_fee \?\? 8\)/);
  assert.match(mobile, /handleSetDefault\(setting\)/);
  assert.match(mobile, /handleDelete\(setting\)/);
  assert.match(mobile, /settings.length <= 1/);
  assert.match(mobile, /setting.is_default/);
});

test('shipping rate mobile cards use flat labels and keep toggle, edit and delete', async () => {
  const source = await readComponent('ShippingFeeTable');
  const mobile = source.slice(
    source.indexOf('const renderMobileCard'),
    source.indexOf('\n  return (\n    <DataTableCard'),
  );
  assert.ok(mobile.includes('<article'));
  assert.doesNotMatch(mobile, /InfoBox|shadow-sm|truncate/);
  assert.match(mobile, /formatCurrency\(rate.price\)/);
  assert.match(mobile, /toggleShippingRateActive\(rate\)/);
  assert.match(mobile, /deleteShippingRate\(rate\)/);
  assert.ok(
    mobile.indexOf('href={`/shipping-fees/${rate.id}`}') <
      mobile.indexOf('onClick={() => toggleShippingRateActive(rate)}'),
    'Edit must be the leftmost action',
  );
  assert.match(mobile, /rate.is_active \? 'bg-emerald-500' : 'bg-amber-500'/);
});

test('COD entries show readable locations and footer statuses while retaining coverage mutations', async () => {
  const source = await readComponent('CodPostcodePanel');
  assert.match(source, /\[overflow-wrap:anywhere\]/);
  assert.match(source, /postcode.is_active \? 'bg-emerald-500' : 'bg-amber-500'/);
  assert.match(source, /mr-auto inline-flex[^"\n]*md:hidden/);
  assert.match(source, /payload: \{ is_active: !postcode.is_active \}/);
  assert.match(source, /deletePostcode.mutateAsync\(postcode.id/);
  assert.match(source, /existingPatterns.has\(normalized\)/);
  assert.match(source, /addPattern\(parts.outwardCode, location\)/);
  assert.match(source, /<ConfirmDialog/);
});
