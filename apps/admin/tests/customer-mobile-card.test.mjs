import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const source = await readFile(
  new URL('../app/views/customers/CustomerListView.tsx', import.meta.url),
  'utf8',
);
const card = source.slice(source.indexOf('renderMobileCard={(customer) =>'));

test('customer mobile cards keep avatars and readable flat metadata with short dates', () => {
  assert.ok(card.includes('<article'), 'use the consistent mobile card layout');
  assert.match(card, /<AvatarImage/);
  assert.match(card, /<AvatarFallback>\{fallbackId\}/);
  for (const label of ['Username', 'Customer tier', 'Phone', 'Created']) {
    assert.match(card, new RegExp(`<dt[^>]*>${label}</dt>`));
  }
  assert.match(card, /customerCreatedDateFormatter.format/);
  assert.match(source, /timeZone: STORE_TIME_ZONE/);
  assert.doesNotMatch(card, /truncate|border-dashed|bg-muted\/30|shadow-sm|uppercase/);
  assert.match(card, /\[overflow-wrap:anywhere\]/);
});

test('customer verification appears in footer with Edit before confirmed Delete', () => {
  const footer = card.slice(card.indexOf('border-t border-border/70'));
  assert.match(footer, /customer.user\?\.is_verified \? 'bg-emerald-500' : 'bg-amber-500'/);
  assert.match(footer, /Email verified/);
  assert.match(footer, /Email unverified/);
  assert.match(footer, /variant="ghost"/);
  assert.match(footer, /<ConfirmDialog/);
  assert.match(footer, /deleteCustomer.mutate\(customer.id/);
  assert.ok(
    footer.indexOf('href={`/customers/edit/${customer.id}`}') < footer.indexOf('<ConfirmDialog'),
  );
});
