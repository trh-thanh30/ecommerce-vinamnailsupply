import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const appDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../app');
const readAppFile = (...segments) => readFile(path.join(appDirectory, ...segments), 'utf8');

test('wishlist uses a typed product-card adapter with resolved pricing metadata', async () => {
  const [wishlistView, adapter] = await Promise.all([
    readAppFile('views', 'wishlist', 'WishListView.tsx'),
    readAppFile('utils', 'wishlist-product-card.ts'),
  ]);

  assert.match(wishlistView, /toWishlistProductCard/);
  assert.doesNotMatch(wishlistView, /as unknown as Product/);
  assert.match(wishlistView, /product=\{toWishlistProductCard\(item\)\}/);

  assert.match(adapter, /displayPrice\s*=\s*Number\(item\.display_price\s*\?\?\s*item\.price\)/);
  assert.match(adapter, /comparePrice\s*=\s*item\.display_compare_price\s*\?\?\s*null/);
  assert.match(adapter, /display_price:\s*displayPrice/);
  assert.match(adapter, /display_compare_price:\s*comparePrice/);
  assert.match(adapter, /price_tier:\s*item\.price_tier/);
  assert.match(adapter, /view_count:\s*item\.product\?\.view_count/);
  assert.match(adapter, /sold_count:\s*item\.product\?\.sold_count/);
  assert.match(adapter, /tax_category:\s*item\.product\?\.tax_category/);
});
