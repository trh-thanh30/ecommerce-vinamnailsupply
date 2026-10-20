import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const source = await readFile(
  new URL('../app/views/wholesale-applications/WholesaleApplicationListView.tsx', import.meta.url),
  'utf8',
);
const card = source.slice(
  source.indexOf('const renderMobileCard'),
  source.indexOf('\n  return (\n    <ListLayOut>'),
);

test('wholesale application mobile cards use flat labelled details and body dates', () => {
  assert.ok(card.includes('<article'));
  for (const label of ['Business name', 'Applicant', 'Message', 'Created']) {
    assert.match(card, new RegExp(`<dt[^>]*>${label}</dt>`));
  }
  assert.doesNotMatch(
    card,
    /Salon Request|border-dashed|shadow-sm|bg-muted\/20|<StatusBadge|truncate/,
  );
  assert.match(card, /wholesaleCreatedDateFormatter.format/);
  assert.match(card, /\[overflow-wrap:anywhere\]/);
  assert.ok(card.indexOf('<time') < card.indexOf('</dl>'));
});

test('wholesale footer preserves status, admin-only pending review and detail dialog', () => {
  const footer = card.slice(card.indexOf('</dl>'));
  assert.match(footer, /wholesaleStatusStyles\[application.status\]/);
  assert.match(footer, /application.status === 'PENDING' && renderActions\(application\)/);
  assert.match(footer, /renderWholesaleDetailDialog\(application\)/);
  assert.match(source, /const canReview = user\?\.role === 'ADMIN'/);
  assert.match(source, /if \(!canReview\)/);
  assert.match(source, /onConfirm=\{\(\) => approve\(application\)\}/);
  assert.match(source, /onConfirm=\{\(\) => reject\(application\)\}/);
});
