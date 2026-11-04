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

test('homepage product grids share one wishlist controller across their cards', async () => {
  const source = await readFile(
    path.join(appDirectory, 'components', 'products', 'ProductCard.tsx'),
    'utf8',
  );
  const productCardSource = source.slice(source.indexOf('export default function ProductCard'));

  assert.match(productCardSource, /const wishlistController = useWishlist\(\)/);
  assert.match(productCardSource, /wishlistController=\{wishlistController\}/);
  assert.match(source, /function ProductCardItemContent/);
});
