import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('mobile hero is immediately navigable and only mounts nearby slide images', async () => {
  const heroBanner = await readFile(
    path.join(appRoot, 'app/views/home/components/HeroBanner.tsx'),
    'utf8',
  );

  assert.match(heroBanner, /aspect-square[\s\S]*md:aspect-auto/);
  assert.match(heroBanner, /mobileSlides\.length > 1/);
  assert.match(heroBanner, /index === 0 \|\| Math\.abs\(index - mobileActiveIndex\) <= 1/);
  assert.match(heroBanner, /priority=\{index === 0\}/);
  assert.doesNotMatch(heroBanner, /canMountMobileCarousel/);
});
