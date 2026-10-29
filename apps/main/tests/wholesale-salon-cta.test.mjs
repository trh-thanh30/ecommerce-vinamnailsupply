import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';

const appRoot = path.resolve(import.meta.dirname, '..');
const readAppFile = (...segments) => readFile(path.join(appRoot, ...segments), 'utf8');

test('homepage renders the salon wholesale CTA', async () => {
  const homepage = await readAppFile('app', 'views', 'home', 'HomePage.tsx');

  assert.match(homepage, /import WholesaleSalonCta/);
  assert.match(homepage, /<WholesaleSalonCta \/>/);
});

test('salon CTA opens the shared wholesale form and is hidden for wholesale customers', async () => {
  const component = await readAppFile(
    'app',
    'views',
    'home',
    'components',
    'WholesaleSalonCta.tsx',
  );

  assert.match(component, /Register for Salon price/);
  assert.match(component, /setShowWholesaleModal\(true\)/);
  assert.match(component, /customer_tier === 'WHOLESALE'/);
  assert.match(component, /@\/app\/components\/wholesale\/FormWholesale/);
  assert.match(component, /\/home\/wholesale-salon\.webp/);
  assert.match(component, /className="[^"]*leading-6[^"]*"/);
  assert.doesNotMatch(component, /\bleading-1\b/);
});
