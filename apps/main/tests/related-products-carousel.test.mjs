import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const appDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('related products requests 50 items and loops on mobile and desktop', async () => {
  const component = await readFile(
    path.join(appDirectory, 'app/(shop)/product-category/components/RelatedProducts.tsx'),
    'utf8',
  );

  assert.match(component, /useRelatedProducts\(productId, 50\)/);
  assert.equal(component.match(/loop:\s*true/g)?.length, 2);
  assert.match(component, /mobileEmblaApi\?\.scrollNext\(\)/);
  assert.match(component, /desktopEmblaApi\?\.scrollNext\(\)/);
});
