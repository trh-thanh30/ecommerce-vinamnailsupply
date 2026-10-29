import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

test('header logo keeps its original size after scrolling', async () => {
  const header = await readFile(
    path.join(repoRoot, 'apps', 'main', 'app', 'components', 'layout', 'Header.tsx'),
    'utf8',
  );

  const logoWrapperStart = header.lastIndexOf('<div', header.indexOf('<LogoHeader />'));
  const logoWrapper = header.slice(logoWrapperStart, header.indexOf('</div>', logoWrapperStart));

  assert.match(logoWrapper, /scale-100/);
  assert.doesNotMatch(logoWrapper, /isScrolled|scale-75|scale-\[/);
});
