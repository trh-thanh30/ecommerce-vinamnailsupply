import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const readRepoFile = (...segments) => readFile(path.join(repoRoot, ...segments), 'utf8');

test('homepage uses one cached aggregate API instead of per-section product requests', async () => {
  const [
    apiHomepage,
    apiCache,
    apiConstants,
    controller,
    clientApi,
    serverApi,
    hook,
    homePage,
    revalidation,
  ] = await Promise.all([
    readRepoFile(
      'apps',
      'api',
      'src',
      'module',
      'settings',
      'services',
      'storefront-homepage.service.ts',
    ),
    readRepoFile(
      'apps',
      'api',
      'src',
      'module',
      'settings',
      'services',
      'storefront-cache.service.ts',
    ),
    readRepoFile(
      'apps',
      'api',
      'src',
      'module',
      'settings',
      'constants',
      'storefront-setting.constants.ts',
    ),
    readRepoFile(
      'apps',
      'api',
      'src',
      'module',
      'settings',
      'controllers',
      'storefront-homepage.controller.ts',
    ),
    readRepoFile('apps', 'main', 'app', 'api', 'settings.api.ts'),
    readRepoFile('apps', 'main', 'app', 'lib', 'storefront-homepage.server.ts'),
    readRepoFile('apps', 'main', 'app', 'hooks', 'useStorefrontHomepage.ts'),
    readRepoFile('apps', 'main', 'app', 'views', 'home', 'HomePage.tsx'),
    readRepoFile('apps', 'main', 'app', 'api', 'revalidate', 'storefront-setting', 'route.ts'),
  ]);

  assert.match(controller, /@Get\('homepage'\)/);
  assert.match(clientApi, /getStorefrontHomepage/);
  assert.match(clientApi, /'\/storefront\/homepage'/);
  assert.match(serverApi, /unstable_cache/);
  assert.match(serverApi, /revalidate: 2 \* 60/);
  assert.match(hook, /STOREFRONT_HOMEPAGE_QUERY_KEY/);
  assert.match(hook, /tokenStore\.hasRefreshToken\(\)/);
  assert.match(homePage, /useStorefrontHomepage/);
  assert.match(homePage, /homepageData\?\.product_sections/);
  assert.match(apiConstants, /STOREFRONT_HOMEPAGE_CACHE_TTL_SECONDS = 120/);
  assert.match(apiCache, /STOREFRONT_HOMEPAGE_CACHE_TTL_SECONDS/);
  assert.match(apiHomepage, /Promise\.all\(/);
  assert.match(revalidation, /revalidateTag\('storefront-homepage'\)/);
});
