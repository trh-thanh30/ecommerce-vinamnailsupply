import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const appDirectory = path.resolve(testDirectory, '..');

const readAppFile = (...segments) => readFile(path.join(appDirectory, ...segments), 'utf8');

test('COD payment option presents delivery coverage as a distinct detail row', async () => {
  const [paymentSection, toggleCard] = await Promise.all([
    readAppFile('app', 'components', 'checkout', 'PaymentSection.tsx'),
    readAppFile('app', 'components', 'checkout', 'ToggleCard.tsx'),
  ]);

  assert.match(paymentSection, /Delivery area/);
  assert.match(paymentSection, /Merseyside \(Liverpool area\) only/);
  assert.match(paymentSection, /Available postcodes/);
  assert.match(paymentSection, /codPostcodePatterns\.map/);
  assert.match(toggleCard, /border-primary-100 bg-primary-50\/30/);
});

test('payment options retain an accessible radio interaction', async () => {
  const source = await readAppFile('app', 'components', 'checkout', 'ToggleCard.tsx');

  assert.match(source, /role="radio"/);
  assert.match(source, /aria-checked=\{isSelected\}/);
  assert.match(source, /rounded-full border/);
});

test('switching from Stripe to COD preserves the COD option viewport position', async () => {
  const source = await readAppFile('app', 'components', 'checkout', 'PaymentSection.tsx');

  assert.match(source, /useLayoutEffect/);
  assert.match(source, /codOptionRef/);
  assert.match(source, /codViewportTopRef/);
  assert.match(source, /getBoundingClientRect\(\)\.top/);
  assert.match(source, /window\.scrollBy\(\{/);
  assert.match(source, /behavior:\s*'auto'/);
  assert.doesNotMatch(source, /scrollIntoView/);
});
