import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';

const appRoot = path.resolve(import.meta.dirname, '..');

test('storefront applies the required browser security headers', async () => {
  const configUrl = pathToFileURL(path.join(appRoot, 'next.config.js'));
  const { default: nextConfig } = await import(`${configUrl.href}?security-test=${Date.now()}`);
  const rules = await nextConfig.headers();
  const globalRule = rules.find((rule) => rule.source === '/:path*');
  const headers = new Map(globalRule?.headers.map(({ key, value }) => [key, value]));

  assert.equal(nextConfig.poweredByHeader, false);
  assert.equal(headers.get('X-Frame-Options'), 'DENY');
  assert.match(headers.get('Permissions-Policy') ?? '', /camera=\(\)/);
  assert.match(headers.get('Content-Security-Policy') ?? '', /frame-ancestors 'none'/);
  assert.match(headers.get('Content-Security-Policy') ?? '', /https:\/\/js\.stripe\.com/);
});

test('storefront publishes a valid security contact', async () => {
  const securityTxt = await readFile(
    path.join(appRoot, 'public', '.well-known', 'security.txt'),
    'utf8',
  );

  assert.match(securityTxt, /^Contact: mailto:/m);
  assert.match(securityTxt, /^Expires: /m);
  assert.match(securityTxt, /^Canonical: https:\/\/vinamnailsupply\.co\.uk/m);
});
