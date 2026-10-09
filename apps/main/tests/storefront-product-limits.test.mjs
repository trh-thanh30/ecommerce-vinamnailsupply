import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const readRepoFile = (...segments) => readFile(path.join(repoRoot, ...segments), 'utf8');

test('all three homepage product limits flow from settings to the landing page', async () => {
  const [sharedSettings, prismaSchema, apiDto, apiService, adminSchema, adminSection, homePage] =
    await Promise.all([
      readRepoFile('packages', 'shared', 'src', 'types', 'settings.ts'),
      readRepoFile('apps', 'api', 'prisma', 'schema.prisma'),
      readRepoFile('apps', 'api', 'src', 'module', 'settings', 'dto', 'storefront-setting.dto.ts'),
      readRepoFile('apps', 'api', 'src', 'module', 'settings', 'storefront-setting.service.ts'),
      readRepoFile('apps', 'admin', 'app', 'schema', 'settings.schema.ts'),
      readRepoFile(
        'apps',
        'admin',
        'app',
        'views',
        'settings',
        'components',
        'StorefrontHeaderSection.tsx',
      ),
      readRepoFile('apps', 'main', 'app', 'views', 'home', 'HomePage.tsx'),
    ]);

  for (const source of [
    sharedSettings,
    prismaSchema,
    apiDto,
    apiService,
    adminSchema,
    adminSection,
  ]) {
    assert.match(source, /home_most_viewed_limit/);
  }

  assert.match(homePage, /storefrontSetting\?\.home_most_viewed_limit \?\? 20/);
  assert.match(homePage, /<MostViewedProductsSection limit=\{mostViewedLimit\}/);
  assert.doesNotMatch(homePage, /<MostViewedProductsSection limit=\{bestSellersLimit\}/);
});
