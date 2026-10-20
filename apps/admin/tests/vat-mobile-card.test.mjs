import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const source = await readFile(
  new URL('../app/views/settings/VatCategoryListView.tsx', import.meta.url),
  'utf8',
);
const card = source.slice(
  source.indexOf('const renderMobileCard'),
  source.indexOf('\n  return (\n    <ListLayOut>'),
);

test('VAT mobile cards use labelled details, short dates and plain footer statuses', () => {
  assert.ok(card.includes('<article'), 'use the consistent mobile card layout');
  for (const label of ['VAT name', 'Code', 'Rate', 'Products', 'Updated']) {
    assert.match(card, new RegExp(`<dt[^>]*>${label}</dt>`));
  }
  assert.match(card, /getProductCount\(item\)/);
  assert.match(card, /vatUpdatedDateFormatter.format/);
  assert.match(card, /item.is_default/);
  assert.match(card, /item.is_active \? 'bg-emerald-500' : 'bg-amber-500'/);
  assert.doesNotMatch(card, /getStatusBadgeClass|shadow-sm|truncate/);
  assert.match(card, /variant="ghost"/);
  assert.match(card, /href=\{`\/vat\/\$\{item.id\}`\}/);
});

test('VAT audit uses compact metrics without changing checks or refresh actions', () => {
  assert.ok(!source.includes('function AuditPill'), 'remove boxed audit pills');
  assert.match(source, /function AuditMetric/);
  assert.match(source, /grid grid-cols-2/);
  for (const label of ['Default', 'Active', 'Missing VAT', 'Zero VAT orders', 'Zero tax lines']) {
    assert.ok(source.includes(`label="${label}"`), `retain ${label} metric`);
  }
  assert.match(source, /activeDefaults === 1 \? 'pass' : 'warn'/);
  assert.match(source, /ordersVatEnabledWithZeroAmount === 0 \? 'pass' : 'warn'/);
  assert.match(source, /orderItemsPositiveRateWithZeroAmount === 0 \? 'pass' : 'warn'/);
  assert.match(source, /status: 'pass' \| 'warn' \| 'info'/);
  assert.match(source, /onClick=\{\(\) => refetchAudit\(\)\}/);
});
