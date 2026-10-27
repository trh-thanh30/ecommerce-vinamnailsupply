import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readAppFile = (...segments) => readFile(path.join(appRoot, 'app', ...segments), 'utf8');

test('homepage product sections link to their matching product sort', async () => {
  const [homePage, mostViewedSection, shopNowButton, searchView, sortSelect] = await Promise.all([
    readAppFile('views', 'home', 'HomePage.tsx'),
    readAppFile('views', 'home', 'components', 'MostViewedProductsSection.tsx'),
    readAppFile('components', 'ui', 'ShopNowButton.tsx'),
    readAppFile('views', 'search', 'SearchView.tsx'),
    readAppFile('components', 'ui', 'SortSelect.tsx'),
  ]);

  const alternatingSectionPositions = [
    homePage.indexOf('<MostViewedProductsSection'),
    homePage.indexOf('<CampaignSection'),
    homePage.indexOf('<LatestProductsSection'),
    homePage.indexOf('<MiniHero'),
    homePage.indexOf('title={bestSellersSection.title}'),
  ];

  assert.ok(alternatingSectionPositions.every((position) => position >= 0));
  assert.deepEqual(
    alternatingSectionPositions,
    [...alternatingSectionPositions].sort((a, b) => a - b),
  );
  assert.match(mostViewedSection, /title=\{section\.title\}/);
  assert.match(mostViewedSection, /sort_by: 'view_count'/);
  assert.match(mostViewedSection, /sort: 'desc'/);
  assert.match(
    mostViewedSection,
    /resolveHomepageSectionActionHref\(section, '\/search\?sort=popularity'\)/,
  );
  assert.match(shopNowButton, /href=\{href\}/);
  assert.match(homePage, /ShopNowButton href=\{bestSellersHref\}/);
  assert.match(homePage, /ShopNowButton href=\{latestProductsHref\}/);
  assert.match(homePage, /ShopNowButton href=\{mostViewedHref\}/);
  assert.match(searchView, /sortValue === 'best-selling'[\s\S]*sortBy = 'sold_count'/);
  assert.match(searchView, /encodeURIComponent\(initialSort\)/);
  assert.match(sortSelect, /value: 'best-selling'/);
});
