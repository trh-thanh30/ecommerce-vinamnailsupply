import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const source = await readFile(
  new URL('../app/views/categories/CategoryProductsList.tsx', import.meta.url),
  'utf8',
);
const mobileCard = source.slice(
  source.indexOf('const renderMobileCard'),
  source.indexOf('\n  return (\n    <>'),
);

test('category mobile products use the full-width image and labelled catalog layout', () => {
  assert.match(mobileCard, /aspect-square w-full/);
  assert.match(mobileCard, /className="object-contain"/);
  for (const label of ['Product name', 'SKU', 'Category', 'Brand', 'Price', 'Created']) {
    assert.match(mobileCard, new RegExp(`<dt[^>]*>${label}</dt>`));
  }
  assert.doesNotMatch(mobileCard, /object-cover|border-dashed|shadow-sm/);
  assert.match(mobileCard, /mr-auto inline-flex/);
  assert.match(mobileCard, /onClick=\{\(\) => void openProductEditor\(product\)\}/);
  assert.match(source, /<EditProductModal/);
});

test('category products format prices and dates consistently with the catalog', () => {
  assert.match(source, /formatCurrency\(lowestVariant.price\)/);
  assert.match(source, /formatCurrency\(product.base_price\)/);
  assert.doesNotMatch(source, /From \$\$|toFixed\(2\)/);
  assert.match(source, /timeZone: STORE_TIME_ZONE/);
  assert.match(mobileCard, /productCreatedDateFormatter.format/);
});
