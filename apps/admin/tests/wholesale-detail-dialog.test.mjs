import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync(
  new URL('../app/views/wholesale-applications/WholesaleApplicationListView.tsx', import.meta.url),
  'utf8',
);
const dialog = source.slice(
  source.indexOf('const renderWholesaleDetailDialog'),
  source.indexOf('const columns:'),
);

test('wholesale detail has flat, wrapping sections and plain status', () => {
  assert.doesNotMatch(dialog, /shadow-sm|<Badge|<StatusBadge|bg-muted\/20|line-clamp/);
  assert.match(dialog, /wholesaleStatusStyles\[application.status\].label/);
  assert.match(dialog, /\[overflow-wrap:anywhere\]/);
  for (const field of [
    'customer.username',
    'customer.customer_tier',
    'email',
    'phone',
    'postcode',
    'address',
    'business_name',
    'message',
    'admin_note',
    'reviewed_at',
  ]) {
    assert.ok(dialog.includes(`application.${field}`), field);
  }
  assert.match(dialog, /Email verified/);
  assert.match(dialog, /wholesaleCreatedDateFormatter.format/);
});

test('wholesale detail keeps scroll in body and pending review in fixed footer', () => {
  assert.match(dialog, /flex-col gap-0/);
  assert.match(dialog, /min-h-0 flex-1[^"]*overflow-y-auto/);
  assert.match(dialog, /application.status === 'PENDING' && \(/);
  assert.match(dialog, /shrink-0 border-t/);
  assert.match(dialog, /renderActions\(application, true\)/);
  assert.match(source, /showLabels && 'Approve'/);
  assert.match(source, /showLabels && 'Reject'/);
});
