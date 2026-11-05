import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const appDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../app');

test('product grids mount one responsive card tree and avoid mobile hover images', async () => {
  const source = await readFile(
    path.join(appDirectory, 'components', 'products', 'ProductCard.tsx'),
    'utf8',
  );
  const productCardSource = source.slice(source.indexOf('export default function ProductCard'));

  assert.equal(productCardSource.match(/products\.map/g)?.length, 1);
  assert.match(productCardSource, /grid-cols-2/);
  assert.match(productCardSource, /md:grid-cols-3/);
  assert.match(productCardSource, /enableHoverImage=\{canRenderHoverImage\}/);
  assert.match(source, /sizes=\{PRODUCT_CARD_IMAGE_SIZES\}/);
  assert.match(source, /enableHoverImage && imgSrcHover/);
});

test('homepage product grids share cart and wishlist controllers across their cards', async () => {
  const source = await readFile(
    path.join(appDirectory, 'components', 'products', 'ProductCard.tsx'),
    'utf8',
  );
  const productCardSource = source.slice(source.indexOf('export default function ProductCard'));

  assert.match(productCardSource, /const wishlistController = useWishlist\(\)/);
  assert.match(productCardSource, /const cartController = useCart\(\)/);
  assert.match(productCardSource, /wishlistController=\{wishlistController\}/);
  assert.match(productCardSource, /cartController=\{cartController\}/);
  assert.match(source, /function ProductCardItemContent/);
  assert.doesNotMatch(productCardSource, /<AddToBasketButton/);
  assert.equal(source.match(/<ControlledAddToBasketButton/g)?.length, 2);
});

test('product action loading is scoped to the product being changed', async () => {
  const [wishlistHook, wishlistButton, cartHook, cartButton] = await Promise.all([
    readFile(path.join(appDirectory, 'hooks', 'useWishlist.ts'), 'utf8'),
    readFile(path.join(appDirectory, 'components', 'products', 'AddToWishlistButton.tsx'), 'utf8'),
    readFile(path.join(appDirectory, 'hooks', 'useCart.ts'), 'utf8'),
    readFile(path.join(appDirectory, 'components', 'products', 'AddToBasketButton.tsx'), 'utf8'),
  ]);

  assert.match(wishlistHook, /const isItemPending =/);
  assert.match(wishlistButton, /isItemPending\(product\.id, product\.variant_id\)/);
  assert.doesNotMatch(wishlistButton, /isLoading: isRefreshing/);
  assert.match(cartHook, /const isItemAdding =/);
  assert.match(cartButton, /isItemAdding\(product\.id, product\.variant_id\)/);
});
