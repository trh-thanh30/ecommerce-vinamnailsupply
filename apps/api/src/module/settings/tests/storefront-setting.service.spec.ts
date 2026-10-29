import { Reflector } from '@nestjs/core';
import { customer_tier, user_role } from '@prisma/client';
import { Roles } from 'app/common/decorators/roles.decorator';
import { SettingsController } from '../controllers/settings.controller';
import { HomepageProductSectionService } from '../services/homepage-product-section.service';
import { StorefrontCacheService } from '../services/storefront-cache.service';
import { StorefrontHomepageService } from '../services/storefront-homepage.service';
import { StorefrontSettingService } from '../services/storefront-setting.service';

jest.mock('app/module/assets/assets.service', () => ({
  AssetsService: class AssetsService {},
}));

describe('storefront homepage runtime services', () => {
  afterEach(() => jest.restoreAllMocks());

  function buildRuntime(
    config: {
      internalUrl?: string;
      revalidationSecret?: string;
    } = {},
  ) {
    const redis = {
      get: jest.fn().mockResolvedValue(null),
      set: jest.fn().mockResolvedValue('OK'),
      del: jest.fn().mockResolvedValue(1),
    };
    const cache = new StorefrontCacheService(redis as never, config);
    const reader = { getSetting: jest.fn() };
    const products = {
      findHomepageSectionProducts: jest.fn(),
      resolveHomepageProductSection: jest.fn(),
    };
    const homepage = new StorefrontHomepageService(
      reader as never,
      products as never,
      cache,
    );
    const prisma = {
      product: { count: jest.fn() },
      category: { findFirst: jest.fn() },
      homepageProductSection: { updateMany: jest.fn() },
    };
    const sections = new HomepageProductSectionService(
      prisma as never,
      products as never,
    );

    return { cache, homepage, sections, redis, reader, products, prisma };
  }

  it('revalidates Next.js through the configured internal URL', async () => {
    const fetchMock = jest
      .spyOn(global, 'fetch')
      .mockResolvedValue({ ok: true } as Response);
    const { cache } = buildRuntime({
      internalUrl: 'http://storefront:3000/',
      revalidationSecret: 'a'.repeat(32),
    });

    await cache.invalidate();

    expect(fetchMock).toHaveBeenCalledWith(
      'http://storefront:3000/api/revalidate/storefront-setting',
      expect.objectContaining({
        method: 'POST',
        headers: { 'x-storefront-revalidation-secret': 'a'.repeat(32) },
      }),
    );
  });

  it('serves a tier-specific homepage response from Redis', async () => {
    const { homepage, redis, reader, products } = buildRuntime();
    const cached = {
      setting: { id: 'default', homepage_product_sections: [] },
      product_sections: [],
    };
    redis.get.mockResolvedValue(JSON.stringify(cached));

    await expect(
      homepage.getHomepage({
        role: user_role.USER,
        customer_tier: customer_tier.WHOLESALE,
      }),
    ).resolves.toEqual(cached);

    expect(redis.get).toHaveBeenCalledWith('storefront:homepage:v1:WHOLESALE');
    expect(reader.getSetting).not.toHaveBeenCalled();
    expect(products.findHomepageSectionProducts).not.toHaveBeenCalled();
  });

  it('filters and orders sections once in the aggregate API', async () => {
    const { homepage, redis, reader, products } = buildRuntime();
    const sections = [
      { id: 'last', position: 2, is_active: true, selection_mode: 'MANUAL' },
      { id: 'hidden', position: 1, is_active: false, selection_mode: 'MANUAL' },
      { id: 'first', position: 0, is_active: true, selection_mode: 'MANUAL' },
    ];
    reader.getSetting.mockResolvedValue({
      id: 'default',
      homepage_product_sections: sections,
    });
    products.findHomepageSectionProducts
      .mockResolvedValueOnce([{ id: 'product-1' }])
      .mockResolvedValueOnce([{ id: 'product-2' }]);

    const result = await homepage.getHomepage();

    expect(result.product_sections.map(({ section }) => section.id)).toEqual([
      'first',
      'last',
    ]);
    expect(products.findHomepageSectionProducts).toHaveBeenCalledTimes(2);
    expect(redis.set).toHaveBeenCalledWith(
      'storefront:homepage:v1:guest',
      expect.any(String),
      120,
    );
  });

  it('previews an unsaved hybrid section through the shared resolver', async () => {
    const { sections, products, prisma } = buildRuntime();
    prisma.product.count.mockResolvedValue(1);
    const resolution = {
      source: { mode: 'DEFAULT_ALGORITHM' },
      counts: { pinned: 1, automatic: 2, total: 3, limit: 3 },
      unavailable_pinned_product_ids: [],
      items: [],
    };
    products.resolveHomepageProductSection.mockResolvedValue(resolution);

    await expect(
      sections.preview(
        {
          selection_mode: 'DEFAULT_ALGORITHM',
          fallback_strategy: 'MOST_VIEWED',
          category_id: null,
          category_sort: 'LATEST',
          include_descendants: true,
          product_limit: 3,
          pinned_product_ids: ['00000000-0000-4000-8000-000000000011'],
          excluded_product_ids: [],
        },
        { role: user_role.ADMIN },
      ),
    ).resolves.toBe(resolution);
  });

  it('protects both save and preview routes with the admin role', () => {
    const reflector = new Reflector();

    expect(
      reflector.get(Roles, SettingsController.prototype.saveStorefrontHomepage),
    ).toEqual([user_role.ADMIN]);
    expect(
      reflector.get(
        Roles,
        SettingsController.prototype.previewHomepageProductSection,
      ),
    ).toEqual([user_role.ADMIN]);
  });

  it('invalidates homepage cache after the legacy banner settings route saves', async () => {
    const { cache } = buildRuntime();
    const invalidate = jest.spyOn(cache, 'invalidate').mockResolvedValue();
    const prisma = {
      storefrontSetting: { upsert: jest.fn().mockResolvedValue({}) },
    };
    const setting = {
      id: 'default',
      hero_banners: [],
      campaign_banners: [],
      mini_banners: [],
    };
    const reader = { getSetting: jest.fn().mockResolvedValue(setting) };
    const sections = {
      syncLegacyLimits: jest.fn().mockResolvedValue(undefined),
    };
    const banners = {
      deleteRemovedAssets: jest.fn().mockResolvedValue(undefined),
    };
    const service = new StorefrontSettingService(
      prisma as never,
      reader as never,
      {} as never,
      sections as never,
      banners as never,
      {} as never,
      cache,
    );

    await service.updateSetting({ header_category_ids: [] });

    expect(invalidate).toHaveBeenCalledTimes(1);
  });
});
