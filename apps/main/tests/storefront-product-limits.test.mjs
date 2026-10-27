import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const readRepoFile = (...segments) => readFile(path.join(repoRoot, ...segments), 'utf8');

test('all three homepage product sections preserve their existing algorithms and limits', async () => {
  const [
    sharedSettings,
    prismaSchema,
    migration,
    apiDto,
    apiService,
    apiReader,
    apiUtils,
    adminSchema,
    adminSection,
    homePage,
    homepageSectionUtils,
    homepageProducts,
  ] = await Promise.all([
    readRepoFile('packages', 'shared', 'src', 'types', 'settings.ts'),
    readRepoFile('apps', 'api', 'prisma', 'schema.prisma'),
    readRepoFile(
      'apps',
      'api',
      'prisma',
      'migrations',
      '20261026000100_add_homepage_product_sections',
      'migration.sql',
    ),
    readRepoFile('apps', 'api', 'src', 'module', 'settings', 'dto', 'storefront-setting.dto.ts'),
    readRepoFile(
      'apps',
      'api',
      'src',
      'module',
      'settings',
      'services',
      'storefront-setting.service.ts',
    ),
    readRepoFile(
      'apps',
      'api',
      'src',
      'module',
      'settings',
      'services',
      'storefront-setting-reader.service.ts',
    ),
    readRepoFile(
      'apps',
      'api',
      'src',
      'module',
      'settings',
      'utils',
      'storefront-setting.utils.ts',
    ),
    readRepoFile('apps', 'admin', 'app', 'schema', 'settings.schema.ts'),
    readRepoFile(
      'apps',
      'admin',
      'app',
      'views',
      'settings',
      'components',
      'HomepageProductSectionsSection.tsx',
    ),
    readRepoFile('apps', 'main', 'app', 'views', 'home', 'HomePage.tsx'),
    readRepoFile(
      'apps',
      'main',
      'app',
      'views',
      'home',
      'utils',
      'homepage-product-section.utils.ts',
    ),
    readRepoFile(
      'apps',
      'api',
      'src',
      'module',
      'product',
      'use-cases',
      'resolve-homepage-product-section.use-case.ts',
    ),
  ]);

  for (const source of [sharedSettings, prismaSchema, apiDto, apiUtils]) {
    assert.match(source, /home_most_viewed_limit/);
  }

  assert.match(adminSchema, /homepage_product_sections/);
  assert.match(adminSection, /homepage_product_sections/);
  assert.doesNotMatch(adminSection, /home_most_viewed_limit/);

  assert.match(prismaSchema, /model HomepageProductSection \{/);
  assert.match(prismaSchema, /model HomepageProductSectionPinnedProduct \{/);
  assert.match(prismaSchema, /enum homepage_product_section_selection_mode \{/);
  assert.match(prismaSchema, /DEFAULT_ALGORITHM/);
  assert.match(prismaSchema, /MANUAL/);
  assert.match(prismaSchema, /CATEGORY/);
  assert.match(prismaSchema, /category_id\s+String\?/);
  assert.match(prismaSchema, /include_descendants\s+Boolean/);
  assert.match(sharedSettings, /DEFAULT_HOMEPAGE_PRODUCT_SECTIONS/);
  assert.match(apiService, /normalizeStorefrontPayload/);
  assert.match(apiReader, /homepage_product_sections: setting\.homepage_product_sections\.map/);

  for (const kind of ['MOST_VIEWED', 'LATEST_PRODUCTS', 'BEST_SELLERS']) {
    assert.match(migration, new RegExp(`'${kind}'`));
  }

  assert.match(migration, /"home_most_viewed_limit"/);
  assert.match(migration, /"home_latest_products_limit"/);
  assert.match(migration, /"home_best_sellers_limit"/);
  assert.match(migration, /'DEFAULT_ALGORITHM'::"homepage_product_section_selection_mode"/);
  assert.match(migration, /"homepage_product_section_category_id_fkey"/);

  assert.match(homePage, /'MOST_VIEWED'/);
  assert.match(homePage, /'LATEST_PRODUCTS'/);
  assert.match(homePage, /'BEST_SELLERS'/);
  assert.match(homePage, /import \{ resolveHomepageProductSection \}/);
  assert.match(homepageSectionUtils, /export function resolveHomepageProductSection/);
  assert.match(homepageSectionUtils, /setting\?\.homepage_product_sections\?\.find/);
  assert.match(homepageSectionUtils, /DEFAULT_HOMEPAGE_PRODUCT_SECTIONS\.find/);
  assert.match(homepageSectionUtils, /product_limit: legacyLimit/);
  assert.match(homepageProducts, /take: remaining/);
  assert.match(homepageProducts, /created_at: 'desc'/);
  assert.match(homepageProducts, /view_count: 'desc'/);
  assert.match(homepageProducts, /sold_count: 'desc'/);
});
