import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

test('homepage category cards scroll in one row on mobile and become a grid on larger screens', async () => {
  const [source, divider] = await Promise.all([
    readFile(
      path.join(
        repoRoot,
        'apps',
        'main',
        'app',
        'views',
        'home',
        'components',
        'AllCategoriesStrip.tsx',
      ),
      'utf8',
    ),
    readFile(
      path.join(repoRoot, 'apps', 'main', 'app', 'components', 'ui', 'SectionDivider.tsx'),
      'utf8',
    ),
  ]);

  const dividerIndex = source.indexOf('title="Discover Our Categories"');
  const controlsIndex = source.indexOf('aria-label="Previous categories"');
  const scrollContainerIndex = source.indexOf('className="custom-scrollbar');
  const scrollContainer = source.slice(scrollContainerIndex, scrollContainerIndex + 500);

  assert.ok(dividerIndex >= 0 && dividerIndex < scrollContainerIndex);
  assert.ok(controlsIndex > dividerIndex && controlsIndex < scrollContainerIndex);
  assert.match(scrollContainer, /className="[^"]*\bflex\b[^"]*"/);
  assert.match(scrollContainer, /className="[^"]*\boverflow-x-auto\b[^"]*"/);
  assert.match(scrollContainer, /className="[^"]*\bsm:grid\b[^"]*"/);
  assert.match(scrollContainer, /className="[^"]*\bsm:overflow-visible\b[^"]*"/);
  assert.doesNotMatch(scrollContainer, /className="[^"]*\bgrid-cols-2\b[^"]*"/);
  assert.doesNotMatch(scrollContainer, /className="[^"]*\bpx-2\b[^"]*"/);
  assert.match(scrollContainer, /className="[^"]*\bgap-3\b[^"]*"/);
  assert.equal(source.match(/w-\[calc\(\(100%_-_0\.75rem\)\/2\)\]/g)?.length, 2);
  assert.match(source, /controls=\{/);
  assert.match(source, /aria-label="Previous categories"/);
  assert.match(source, /aria-label="Next categories"/);
  assert.doesNotMatch(source, /absolute left-0|absolute right-0/);
  assert.match(source, /className="[^"]*\bh-20\b[^"]*\bshrink-0\b[^"]*\bborder-t\b[^"]*"/);
  assert.match(
    source,
    /className="[^"]*\bmin-h-10\b[^"]*\bitems-center\b[^"]*\bjustify-center\b[^"]*"/,
  );
  assert.match(divider, /items-center gap-2 sm:gap-4/);
  assert.match(divider, /h-px min-w-4 flex-1 bg-primary-100/);
});
