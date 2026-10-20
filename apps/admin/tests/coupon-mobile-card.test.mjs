import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const source = await readFile(
  new URL('../app/features/coupons/components/CouponTable.tsx', import.meta.url),
  'utf8',
);
const card = source.slice(
  source.indexOf('const renderMobileCard'),
  source.indexOf('\n  return (\n    <DataTableCard'),
);

test('mobile coupon cards use flat details, short dates and footer text status', () => {
  assert.ok(card.includes('<article'), 'use the shared mobile card visual layout');
  assert.match(card, /grid grid-cols-2 gap-3/);
  assert.match(card, /line-clamp-2/);
  assert.doesNotMatch(card, /shadow-sm|border-dashed|bg-muted\/40|tracking-\[0.18em\]/);
  assert.match(card, /couponValidityDateFormatter.formatRange/);
  assert.match(source, /timeZone: STORE_TIME_ZONE/);
  const footer = card.slice(card.indexOf('border-t border-border/70'));
  assert.match(footer, /coupon.is_active \? 'Active' : 'Inactive'/);
  assert.match(footer, /coupon.is_active \? 'bg-emerald-500' : 'bg-amber-500'/);
  assert.match(footer, /variant="ghost"/);
});

test('mobile coupon cards preserve discounts, tiers, stacking, usage and delete confirmation', () => {
  for (const field of [
    'formatCouponValue(coupon)',
    'visibleTiers.map',
    'hiddenTierCount',
    'coupon.allow_coupon_stacking',
    'coupon.allow_loyalty_stacking',
    'coupon.usage_count',
    'coupon.usage_limit',
  ]) {
    assert.ok(card.includes(field), `preserve ${field}`);
  }
  assert.match(card, /role="progressbar"/);
  assert.ok(
    card.includes('h-1.5 w-full overflow-hidden rounded-full bg-muted-foreground/25'),
    'usage track should be 6px tall with a clearer neutral background',
  );
  assert.match(card, /<ConfirmDialog/);
  assert.match(card, /deleteCoupon.mutate\(coupon.id/);
  assert.match(card, /href=\{`\/coupons\/\$\{coupon.id\}`\}/);
  assert.match(card, /No expiry/);
});
