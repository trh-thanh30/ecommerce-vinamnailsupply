import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readAppFile = (...segments) => readFile(path.join(appRoot, 'app', ...segments), 'utf8');

test('server loaders use the server-only fetch client without browser Axios interceptors', async () => {
  const [serverApi, storefrontSetting] = await Promise.all([
    readAppFile('lib', 'server-api.ts'),
    readAppFile('lib', 'storefront-setting.server.ts'),
  ]);

  assert.match(serverApi, /import 'server-only'/);
  assert.match(serverApi, /SERVER_API_URL/);
  assert.match(serverApi, /NEXT_PUBLIC_API_URL/);
  assert.match(serverApi, /await fetch\(/);
  assert.match(serverApi, /cache: 'no-store'/);
  assert.match(serverApi, /AbortSignal\.timeout/);
  assert.doesNotMatch(serverApi, /\baxios\b|\bhttp\.interceptors\b/);

  assert.match(storefrontSetting, /serverApi\.get<StorefrontSetting>/);
  assert.match(storefrontSetting, /unstable_cache/);
  assert.doesNotMatch(storefrontSetting, /\bfetch\(/);
});
