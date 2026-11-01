import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const appDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../app');

test('homepage keeps section shells but hides public products while personalized prices load', async () => {
  const source = await readFile(path.join(appDirectory, 'views', 'home', 'HomePage.tsx'), 'utf8');

  assert.match(source, /useAuthStore/);
  assert.match(source, /homepageData\?\.product_sections\s*\?\?/);
  assert.match(source, /initialHomepageData\?\.product_sections\s*\?\?/);
  assert.match(source, /pricingTier !== ['"]GUEST['"] && !homepageData/);
  assert.match(source, /products=\{isProductSectionLoading \? undefined :/);
});
