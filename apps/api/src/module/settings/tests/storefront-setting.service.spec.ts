import { Reflector } from '@nestjs/core';
import { customer_tier, user_role } from '@prisma/client';
import { Roles } from 'app/common/decorators/roles.decorator';
import { SettingsController } from '../controllers/settings.controller';
import { HomepageProductSectionService } from '../services/homepage-product-section.service';
import { StorefrontBannerService } from '../services/storefront-banner.service';
import { StorefrontCacheService } from '../services/storefront-cache.service';
import { StorefrontHomepageService } from '../services/storefront-homepage.service';
import { StorefrontHomepageEditorService } from '../services/storefront-homepage-editor.service';
import { StorefrontSettingReaderService } from '../services/storefront-setting-reader.service';
import { StorefrontSettingService } from '../services/storefront-setting.service';

jest.mock('app/module/assets/assets.service', () => ({
  AssetsService: class AssetsService {},
}));

describe('StorefrontSettingService homepage product sections', () => {
  const originalStorefrontUrl = process.env.FRONTEND_URL;
  const originalInternalStorefrontUrl = process.env.STOREFRONT_INTERNAL_URL;
  const originalRevalidationSecret = process.env.STOREFRONT_REVALIDATION_SECRET;

  afterEach(() => {
    jest.restoreAllMocks();
    if (originalStorefrontUrl === undefined) {
      delete process.env.FRONTEND_URL;
    } else {
      process.env.FRONTEND_URL = originalStorefrontUrl;
    }

    if (originalInternalStorefrontUrl === undefined) {
      delete process.env.STOREFRONT_INTERNAL_URL;
    } else {
      process.env.STOREFRONT_INTERNAL_URL = originalInternalStorefrontUrl;
    }

    if (originalRevalidationSecret === undefined) {
      delete process.env.STOREFRONT_REVALIDATION_SECRET;
    } else {
      process.env.STOREFRONT_REVALIDATION_SECRET = originalRevalidationSecret;
    }
  });

  function buildService(
    section: {
      id: string;
      fallback_strategy: string;
      product_limit?: number;
      _count?: { pinned_products: number };
    } | null = {
      id: '00000000-0000-4000-8000-000000000001',
      fallback_strategy: 'MOST_VIEWED',
      product_limit: 24,
      _count: { pinned_products: 1 },
    },
  ) {
    delete process.env.FRONTEND_URL;
    delete process.env.STOREFRONT_INTERNAL_URL;
    delete process.env.STOREFRONT_REVALIDATION_SECRET;

    const updatedSection = {
      id: section?.id,
      key: 'most-viewed',
      title: 'POPULAR NOW',
      fallback_strategy: 'MOST_VIEWED',
      product_limit: 24,
      is_active: false,
      pinned_products: [{ product_id: 'product-1' }],
    };
    const homepageProductSection = {
      findFirst: jest.fn().mockResolvedValue(section),
      findMany: jest
        .fn()
        .mockResolvedValue([
          { id: '00000000-0000-4000-8000-000000000001' },
          { id: '00000000-0000-4000-8000-000000000002' },
          { id: '00000000-0000-4000-8000-000000000003' },
        ]),
      update: jest.fn().mockResolvedValue(updatedSection),
      count: jest.fn().mockResolvedValue(3),
      create: jest.fn().mockResolvedValue(updatedSection),
      delete: jest.fn().mockResolvedValue(updatedSection),
    };
    const homepageProductSectionPinnedProduct = {
      deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
      createMany: jest.fn().mockResolvedValue({ count: 2 }),
    };
    const product = { count: jest.fn().mockResolvedValue(2) };
    const category = {
      findFirst: jest.fn().mockResolvedValue({
        id: '00000000-0000-4000-8000-000000000021',
      }),
    };
    const storefrontSetting = {
      update: jest.fn().mockResolvedValue({}),
      findUnique: jest.fn(),
    };
    const productService = {
      findHomepageSectionProducts: jest.fn().mockResolvedValue([]),
      resolveHomepageProductSection: jest.fn(),
    };
    const redisService = {
      get: jest.fn().mockResolvedValue(null),
      set: jest.fn().mockResolvedValue('OK'),
      del: jest.fn().mockResolvedValue(1),
    };
    const transactionClient = {
      homepageProductSection,
      homepageProductSectionPinnedProduct,
      storefrontSetting,
    };
    const prisma = {
      homepageProductSection,
      homepageProductSectionPinnedProduct,
      product,
      category,
      storefrontSetting,
      $transaction: jest.fn((input) =>
        Array.isArray(input) ? Promise.all(input) : input(transactionClient),
      ),
    };
    const assetsService = {
      uploadFile: jest.fn(),
      deleteAssetByUrl: jest.fn().mockResolvedValue(undefined),
    };
    const cache = new StorefrontCacheService(redisService as never);
    const reader = new StorefrontSettingReaderService(prisma as never);
    const homepage = new StorefrontHomepageService(
      reader,
      productService as never,
      cache,
    );
    const sections = new HomepageProductSectionService(
      prisma as never,
      productService as never,
      cache,
    );
    const banners = new StorefrontBannerService(
      prisma as never,
      assetsService as never,
      reader,
    );
    const homepageEditor = new StorefrontHomepageEditorService(
      prisma as never,
      reader,
      banners,
      cache,
    );
    const service = new StorefrontSettingService(
      prisma as never,
      reader,
      homepage,
      sections,
      banners,
      homepageEditor,
    );

    return {
      service,
      homepageProductSection,
      homepageProductSectionPinnedProduct,
      product,
      category,
      storefrontSetting,
      productService,
      redisService,
      reader,
      prisma,
    };
  }

  it('updates only editable fields and keeps the legacy limit synchronized', async () => {
    const { service, homepageProductSection, storefrontSetting } =
      buildService();

    await expect(
      service.updateHomepageProductSection(
        '00000000-0000-4000-8000-000000000001',
        {
          title: '  POPULAR NOW  ',
          product_limit: 24,
          is_active: false,
        },
      ),
    ).resolves.toEqual(
      expect.objectContaining({
        title: 'POPULAR NOW',
        product_limit: 24,
        is_active: false,
        pinned_product_ids: ['product-1'],
      }),
    );

    expect(homepageProductSection.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          title: 'POPULAR NOW',
          product_limit: 24,
          is_active: false,
        },
      }),
    );
    expect(storefrontSetting.update).toHaveBeenCalledWith({
      where: { id: 'default' },
      data: { home_most_viewed_limit: 24 },
    });
  });

  it('updates an existing custom section without synchronizing legacy limits', async () => {
    const { service, homepageProductSection, storefrontSetting } = buildService(
      {
        id: '00000000-0000-4000-8000-000000000099',
        fallback_strategy: 'NONE',
      },
    );

    await expect(
      service.updateHomepageProductSection(
        '00000000-0000-4000-8000-000000000099',
        { title: 'Custom section' },
      ),
    ).resolves.toEqual(expect.objectContaining({ title: 'POPULAR NOW' }));

    expect(homepageProductSection.update).toHaveBeenCalled();
    expect(storefrontSetting.update).not.toHaveBeenCalled();
  });

  it('creates a custom manual section at the end of the homepage', async () => {
    const { service, homepageProductSection } = buildService();
    const productIds = [
      '00000000-0000-4000-8000-000000000011',
      '00000000-0000-4000-8000-000000000012',
    ];
    homepageProductSection.findFirst
      .mockResolvedValueOnce({ position: 2 })
      .mockResolvedValueOnce({ position: 2 });
    homepageProductSection.create.mockResolvedValue({
      id: '00000000-0000-4000-8000-000000000099',
      fallback_strategy: 'NONE',
      selection_mode: 'MANUAL',
      pinned_products: productIds.map((product_id) => ({ product_id })),
    });

    await expect(
      service.createHomepageProductSection({
        title: 'Featured colours',
        selection_mode: 'MANUAL',
        category_id: null,
        category_sort: 'LATEST',
        include_descendants: true,
        product_limit: 20,
        is_active: true,
        pinned_product_ids: productIds,
      }),
    ).resolves.toEqual(
      expect.objectContaining({
        fallback_strategy: 'NONE',
        pinned_product_ids: productIds,
      }),
    );

    expect(homepageProductSection.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          title: 'Featured colours',
          fallback_strategy: 'NONE',
          position: 3,
          pinned_products: {
            create: productIds.map((product_id, position) => ({
              product_id,
              position,
            })),
          },
        }),
      }),
    );
  });

  it('deletes custom sections but protects system sections', async () => {
    const { service, homepageProductSection } = buildService({
      id: '00000000-0000-4000-8000-000000000099',
      fallback_strategy: 'NONE',
    });

    await expect(
      service.deleteHomepageProductSection(
        '00000000-0000-4000-8000-000000000099',
      ),
    ).resolves.toEqual({ id: '00000000-0000-4000-8000-000000000099' });
    expect(homepageProductSection.delete).toHaveBeenCalledWith({
      where: { id: '00000000-0000-4000-8000-000000000099' },
    });

    homepageProductSection.findFirst.mockResolvedValueOnce(null);
    await expect(
      service.deleteHomepageProductSection(
        '00000000-0000-4000-8000-000000000001',
      ),
    ).rejects.toThrow('Custom homepage product section not found');
  });

  it('revalidates the storefront cache after a successful update', async () => {
    const fetchMock = jest
      .spyOn(global, 'fetch')
      .mockResolvedValue({ ok: true } as Response);
    const { service } = buildService();
    process.env.FRONTEND_URL = 'https://storefront.example.com/';
    process.env.STOREFRONT_REVALIDATION_SECRET = 'a'.repeat(32);

    await service.updateHomepageProductSection(
      '00000000-0000-4000-8000-000000000001',
      { title: 'Popular now' },
    );

    expect(fetchMock).toHaveBeenCalledWith(
      'https://storefront.example.com/api/revalidate/storefront-setting',
      expect.objectContaining({
        method: 'POST',
        headers: { 'x-storefront-revalidation-secret': 'a'.repeat(32) },
      }),
    );
  });

  it('prefers the internal storefront URL for cache revalidation', async () => {
    const fetchMock = jest
      .spyOn(global, 'fetch')
      .mockResolvedValue({ ok: true } as Response);
    const { service } = buildService();
    process.env.FRONTEND_URL = 'https://public.example.com';
    process.env.STOREFRONT_INTERNAL_URL = 'http://storefront:3000/';
    process.env.STOREFRONT_REVALIDATION_SECRET = 'a'.repeat(32);

    await service.updateHomepageProductSection(
      '00000000-0000-4000-8000-000000000001',
      { title: 'Popular now' },
    );

    expect(fetchMock).toHaveBeenCalledWith(
      'http://storefront:3000/api/revalidate/storefront-setting',
      expect.any(Object),
    );
  });

  it('serves a tier-specific homepage response from Redis', async () => {
    const { service, redisService, productService, storefrontSetting } =
      buildService();
    const cached = {
      setting: { id: 'default', homepage_product_sections: [] },
      product_sections: [],
    };
    redisService.get.mockResolvedValue(JSON.stringify(cached));

    await expect(
      service.getHomepage({
        role: user_role.USER,
        customer_tier: customer_tier.WHOLESALE,
      }),
    ).resolves.toEqual(cached);

    expect(redisService.get).toHaveBeenCalledWith(
      'storefront:homepage:v1:WHOLESALE',
    );
    expect(storefrontSetting.findUnique).not.toHaveBeenCalled();
    expect(productService.findHomepageSectionProducts).not.toHaveBeenCalled();
  });

  it('builds and caches active homepage sections in configured order', async () => {
    const { service, redisService, productService, reader } = buildService();
    const sections = [
      {
        id: 'section-2',
        position: 2,
        is_active: true,
        selection_mode: 'DEFAULT_ALGORITHM',
      },
      {
        id: 'section-inactive',
        position: 1,
        is_active: false,
        selection_mode: 'DEFAULT_ALGORITHM',
      },
      {
        id: 'section-1',
        position: 0,
        is_active: true,
        selection_mode: 'DEFAULT_ALGORITHM',
      },
    ];
    jest.spyOn(reader, 'getSetting').mockResolvedValue({
      id: 'default',
      homepage_product_sections: sections,
    } as never);
    productService.findHomepageSectionProducts
      .mockResolvedValueOnce([{ id: 'product-1' }])
      .mockResolvedValueOnce([{ id: 'product-2' }]);

    const result = await service.getHomepage();

    expect(
      result.product_sections.map(({ section: current }) => current.id),
    ).toEqual(['section-1', 'section-2']);
    expect(productService.findHomepageSectionProducts).toHaveBeenCalledTimes(2);
    expect(productService.findHomepageSectionProducts.mock.calls[0]?.[0]).toBe(
      sections[2],
    );
    expect(productService.findHomepageSectionProducts.mock.calls[1]?.[0]).toBe(
      sections[0],
    );
    expect(redisService.set).toHaveBeenCalledWith(
      'storefront:homepage:v1:guest',
      expect.any(String),
      120,
    );
  });

  it('clears guest and tier homepage caches after section changes', async () => {
    const { service, redisService } = buildService();

    await service.updateHomepageProductSection(
      '00000000-0000-4000-8000-000000000001',
      { title: 'Popular now' },
    );

    expect(redisService.del).toHaveBeenCalledWith(
      'storefront:homepage:v1:guest',
    );
    expect(redisService.del).toHaveBeenCalledWith(
      'storefront:homepage:v1:WHOLESALE',
    );
  });

  it('restricts section updates to administrators', () => {
    const roles = new Reflector().get(
      Roles,

      SettingsController.prototype.updateHomepageProductSection,
    );

    expect(roles).toEqual([user_role.ADMIN]);
  });

  it('replaces pinned products in their requested order without changing the source', async () => {
    const {
      service,
      homepageProductSection,
      homepageProductSectionPinnedProduct,
    } = buildService();
    const productIds = [
      '00000000-0000-4000-8000-000000000011',
      '00000000-0000-4000-8000-000000000012',
    ];
    homepageProductSection.update.mockResolvedValue({
      id: '00000000-0000-4000-8000-000000000001',
      selection_mode: 'MANUAL',
      pinned_products: productIds.map((product_id) => ({ product_id })),
    });

    await expect(
      service.replaceHomepageProductSectionPins(
        '00000000-0000-4000-8000-000000000001',
        { pinned_product_ids: productIds },
      ),
    ).resolves.toEqual(
      expect.objectContaining({
        selection_mode: 'MANUAL',
        pinned_product_ids: productIds,
      }),
    );

    expect(homepageProductSectionPinnedProduct.deleteMany).toHaveBeenCalledWith(
      {
        where: { section_id: '00000000-0000-4000-8000-000000000001' },
      },
    );
    expect(homepageProductSectionPinnedProduct.createMany).toHaveBeenCalledWith(
      {
        data: productIds.map((product_id, position) => ({
          section_id: '00000000-0000-4000-8000-000000000001',
          product_id,
          position,
        })),
      },
    );
  });

  it('clears pins without changing the section source', async () => {
    const {
      service,
      homepageProductSection,
      homepageProductSectionPinnedProduct,
    } = buildService();
    homepageProductSection.update.mockResolvedValue({
      id: '00000000-0000-4000-8000-000000000001',
      selection_mode: 'DEFAULT_ALGORITHM',
      pinned_products: [],
    });

    await service.replaceHomepageProductSectionPins(
      '00000000-0000-4000-8000-000000000001',
      { pinned_product_ids: [] },
    );

    expect(
      homepageProductSectionPinnedProduct.createMany,
    ).not.toHaveBeenCalled();
    expect(homepageProductSection.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { updated_at: expect.any(Date) },
      }),
    );
  });

  it('rejects products that are missing or soft-deleted', async () => {
    const { service, product, prisma } = buildService();
    product.count.mockResolvedValue(0);

    await expect(
      service.replaceHomepageProductSectionPins(
        '00000000-0000-4000-8000-000000000001',
        {
          pinned_product_ids: ['00000000-0000-4000-8000-000000000011'],
        },
      ),
    ).rejects.toThrow('One or more selected products do not exist');

    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('restricts manual product replacement to administrators', () => {
    const roles = new Reflector().get(
      Roles,

      SettingsController.prototype.replaceHomepageProductSectionPins,
    );

    expect(roles).toEqual([user_role.ADMIN]);
  });

  it('previews an unsaved hybrid section through the shared resolver', async () => {
    const { service, productService, product } = buildService();
    product.count.mockResolvedValue(1);
    const resolution = {
      source: { mode: 'DEFAULT_ALGORITHM' },
      counts: { pinned: 1, automatic: 2, total: 3, limit: 3 },
      unavailable_pinned_product_ids: [],
      items: [],
    };
    productService.resolveHomepageProductSection.mockResolvedValue(resolution);

    await expect(
      service.previewHomepageProductSection(
        {
          selection_mode: 'DEFAULT_ALGORITHM',
          fallback_strategy: 'MOST_VIEWED',
          category_id: null,
          category_sort: 'LATEST',
          include_descendants: true,
          product_limit: 3,
          pinned_product_ids: ['00000000-0000-4000-8000-000000000011'],
        },
        { role: user_role.ADMIN },
      ),
    ).resolves.toBe(resolution);

    expect(productService.resolveHomepageProductSection).toHaveBeenCalledWith(
      expect.objectContaining({
        selection_mode: 'DEFAULT_ALGORITHM',
        fallback_strategy: 'MOST_VIEWED',
        pinned_product_ids: ['00000000-0000-4000-8000-000000000011'],
      }),
      { role: user_role.ADMIN },
    );
  });

  it('configures an active category as the automatic source', async () => {
    const { service, homepageProductSection, category } = buildService();
    homepageProductSection.update.mockResolvedValue({
      id: '00000000-0000-4000-8000-000000000001',
      selection_mode: 'CATEGORY',
      category_id: '00000000-0000-4000-8000-000000000021',
      category_sort: 'BEST_SELLERS',
      include_descendants: false,
      pinned_products: [],
    });

    await service.updateHomepageProductSectionSource(
      '00000000-0000-4000-8000-000000000001',
      {
        selection_mode: 'CATEGORY',
        category_id: '00000000-0000-4000-8000-000000000021',
        category_sort: 'BEST_SELLERS',
        include_descendants: false,
      },
    );

    expect(category.findFirst).toHaveBeenCalledWith({
      where: {
        id: '00000000-0000-4000-8000-000000000021',
        is_active: true,
        is_deleted: false,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        is_active: true,
        is_deleted: true,
        parent: { select: { slug: true } },
      },
    });
    expect(homepageProductSection.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          selection_mode: 'CATEGORY',
          category_id: '00000000-0000-4000-8000-000000000021',
          category_sort: 'BEST_SELLERS',
          include_descendants: false,
        },
      }),
    );
  });

  it('rejects inactive or deleted category sources', async () => {
    const { service, homepageProductSection, category } = buildService();
    category.findFirst.mockResolvedValue(null);

    await expect(
      service.updateHomepageProductSectionSource(
        '00000000-0000-4000-8000-000000000001',
        {
          selection_mode: 'CATEGORY',
          category_id: '00000000-0000-4000-8000-000000000021',
          category_sort: 'LATEST',
          include_descendants: true,
        },
      ),
    ).rejects.toThrow('Selected category is unavailable');

    expect(homepageProductSection.update).not.toHaveBeenCalled();
  });

  it('returns a category section to its protected default algorithm', async () => {
    const { service, homepageProductSection } = buildService();

    await service.updateHomepageProductSectionSource(
      '00000000-0000-4000-8000-000000000001',
      { selection_mode: 'DEFAULT_ALGORITHM' },
    );

    expect(homepageProductSection.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          selection_mode: 'DEFAULT_ALGORITHM',
          category_id: null,
        },
      }),
    );
  });

  it('restricts category source updates to administrators', () => {
    const roles = new Reflector().get(
      Roles,

      SettingsController.prototype.updateHomepageProductSectionSource,
    );

    expect(roles).toEqual([user_role.ADMIN]);
  });

  it('restricts custom section creation and deletion to administrators', () => {
    const reflector = new Reflector();

    expect(
      reflector.get(
        Roles,

        SettingsController.prototype.createHomepageProductSection,
      ),
    ).toEqual([user_role.ADMIN]);
    expect(
      reflector.get(
        Roles,

        SettingsController.prototype.deleteHomepageProductSection,
      ),
    ).toEqual([user_role.ADMIN]);
  });

  it('persists the complete homepage section order', async () => {
    const { service, homepageProductSection } = buildService();
    const sectionIds = [
      '00000000-0000-4000-8000-000000000003',
      '00000000-0000-4000-8000-000000000001',
      '00000000-0000-4000-8000-000000000002',
    ];

    await expect(
      service.reorderHomepageProductSections({ section_ids: sectionIds }),
    ).resolves.toEqual({ section_ids: sectionIds });

    expect(homepageProductSection.update).toHaveBeenNthCalledWith(1, {
      where: { id: sectionIds[0] },
      data: { position: 0 },
    });
    expect(homepageProductSection.update).toHaveBeenNthCalledWith(3, {
      where: { id: sectionIds[2] },
      data: { position: 2 },
    });
  });

  it('rejects incomplete homepage section orders', async () => {
    const { service, homepageProductSection } = buildService();

    await expect(
      service.reorderHomepageProductSections({
        section_ids: [
          '00000000-0000-4000-8000-000000000001',
          '00000000-0000-4000-8000-000000000002',
        ],
      }),
    ).rejects.toThrow(
      'Section order must contain every homepage section exactly once',
    );
    expect(homepageProductSection.update).not.toHaveBeenCalled();
  });

  it('restricts section ordering to administrators', () => {
    const roles = new Reflector().get(
      Roles,

      SettingsController.prototype.reorderHomepageProductSections,
    );

    expect(roles).toEqual([user_role.ADMIN]);
  });
});
