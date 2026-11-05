import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readAppFile = (...segments) => readFile(path.join(appRoot, 'app', ...segments), 'utf8');

test('homepage renders content without blank viewport-dependent placeholders', async () => {
  const [homePage, slot] = await Promise.all([
    readAppFile('views', 'home', 'HomePage.tsx'),
    readAppFile('views', 'home', 'components', 'HomepageProductSectionSlot.tsx'),
  ]);

  assert.doesNotMatch(homePage, /DeferredHomeSection/);
  assert.doesNotMatch(homePage, /min-h-(?:55|85|130)/);
  assert.doesNotMatch(slot, /DeferredHomeSection/);
  assert.match(homePage, /<AllCategoriesStrip \/>/);
  assert.match(homePage, /<CampaignSection initialStorefrontSetting=\{storefrontSetting\} \/>/);
  assert.match(homePage, /<MiniHero initialStorefrontSetting=\{storefrontSetting\} \/>/);
});

test('homepage masks only prices while preserving product card layout', async () => {
  const productCard = await readAppFile('components', 'products', 'ProductCard.tsx');
  const productPrice = await readAppFile('components', 'products', 'ProductCardPrice.tsx');

  assert.match(productCard, /isPriceLoading\?: boolean/);
  assert.match(productCard, /visibleBadgeText = isPriceLoading \? null : badgeText/);
  assert.match(productPrice, /<Skeleton className="h-6 w-24 rounded-none" \/>/);
  assert.match(productCard, /disabled=\{isOutOfStock \|\| isPriceLoading\}/);
});
