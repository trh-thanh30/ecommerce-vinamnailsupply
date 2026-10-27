import { Reflector } from '@nestjs/core';
import { user_role } from '@prisma/client';
import { Roles } from 'app/common/decorators/roles.decorator';
import { SettingsController } from './settings.controller';
import { StorefrontSettingService } from './storefront-setting.service';

jest.mock('app/module/assets/assets.service', () => ({
  AssetsService: class AssetsService {},
}));

describe('StorefrontSettingService homepage product sections', () => {
  const originalStorefrontUrl = process.env.FRONTEND_URL;
  const originalRevalidationSecret = process.env.STOREFRONT_REVALIDATION_SECRET;

  afterEach(() => {
    jest.restoreAllMocks();
    if (originalStorefrontUrl === undefined) {
      delete process.env.FRONTEND_URL;
    } else {
      process.env.FRONTEND_URL = originalStorefrontUrl;
    }

    if (originalRevalidationSecret === undefined) {
      delete process.env.STOREFRONT_REVALIDATION_SECRET;
    } else {
      process.env.STOREFRONT_REVALIDATION_SECRET = originalRevalidationSecret;
    }
  });

  function buildService(
    section: { id: string; fallback_strategy: string } | null = {
      id: '00000000-0000-4000-8000-000000000001',
      fallback_strategy: 'MOST_VIEWED',
    },
  ) {
    delete process.env.FRONTEND_URL;
    delete process.env.STOREFRONT_REVALIDATION_SECRET;

    const updatedSection = {
      id: section?.id,
      key: 'most-viewed',
      title: 'POPULAR NOW',
      fallback_strategy: 'MOST_VIEWED',
      product_limit: 24,
      is_active: false,
      selected_products: [{ product_id: 'product-1' }],
    };
    const homepageProductSection = {
      findFirst: jest.fn().mockResolvedValue(section),
      update: jest.fn().mockResolvedValue(updatedSection),
    };
    const homepageProductSectionProduct = {
      deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
      createMany: jest.fn().mockResolvedValue({ count: 2 }),
    };
    const product = { count: jest.fn().mockResolvedValue(2) };
    const category = {
      findFirst: jest.fn().mockResolvedValue({
        id: '00000000-0000-4000-8000-000000000021',
      }),
    };
    const storefrontSetting = { update: jest.fn().mockResolvedValue({}) };
    const transactionClient = {
      homepageProductSection,
      homepageProductSectionProduct,
      storefrontSetting,
    };
    const prisma = {
      homepageProductSection,
      homepageProductSectionProduct,
      product,
      category,
      storefrontSetting,
      $transaction: jest.fn((callback) => callback(transactionClient)),
    };
    const service = new StorefrontSettingService(prisma as never, {} as never);

    return {
      service,
      homepageProductSection,
      homepageProductSectionProduct,
      product,
      category,
      storefrontSetting,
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
        selected_product_ids: ['product-1'],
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

  it('does not allow custom sections through the system-section endpoint', async () => {
    const { service, homepageProductSection } = buildService(null);

    await expect(
      service.updateHomepageProductSection(
        '00000000-0000-4000-8000-000000000099',
        { title: 'Custom section' },
      ),
    ).rejects.toThrow('Homepage product section not found');

    expect(homepageProductSection.update).not.toHaveBeenCalled();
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

  it('restricts section updates to administrators', () => {
    const roles = new Reflector().get(
      Roles,

      SettingsController.prototype.updateHomepageProductSection,
    );

    expect(roles).toEqual([user_role.ADMIN]);
  });

  it('replaces manual products in their requested order', async () => {
    const { service, homepageProductSection, homepageProductSectionProduct } =
      buildService();
    const productIds = [
      '00000000-0000-4000-8000-000000000011',
      '00000000-0000-4000-8000-000000000012',
    ];
    homepageProductSection.update.mockResolvedValue({
      id: '00000000-0000-4000-8000-000000000001',
      selection_mode: 'MANUAL',
      selected_products: productIds.map((product_id) => ({ product_id })),
    });

    await expect(
      service.replaceHomepageProductSectionProducts(
        '00000000-0000-4000-8000-000000000001',
        { product_ids: productIds },
      ),
    ).resolves.toEqual(
      expect.objectContaining({
        selection_mode: 'MANUAL',
        selected_product_ids: productIds,
      }),
    );

    expect(homepageProductSectionProduct.deleteMany).toHaveBeenCalledWith({
      where: { section_id: '00000000-0000-4000-8000-000000000001' },
    });
    expect(homepageProductSectionProduct.createMany).toHaveBeenCalledWith({
      data: productIds.map((product_id, position) => ({
        section_id: '00000000-0000-4000-8000-000000000001',
        product_id,
        position,
      })),
    });
  });

  it('returns to the default algorithm when manual products are cleared', async () => {
    const { service, homepageProductSection, homepageProductSectionProduct } =
      buildService();
    homepageProductSection.update.mockResolvedValue({
      id: '00000000-0000-4000-8000-000000000001',
      selection_mode: 'DEFAULT_ALGORITHM',
      selected_products: [],
    });

    await service.replaceHomepageProductSectionProducts(
      '00000000-0000-4000-8000-000000000001',
      { product_ids: [] },
    );

    expect(homepageProductSectionProduct.createMany).not.toHaveBeenCalled();
    expect(homepageProductSection.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { selection_mode: 'DEFAULT_ALGORITHM' },
      }),
    );
  });

  it('rejects products that are missing or soft-deleted', async () => {
    const { service, product, prisma } = buildService();
    product.count.mockResolvedValue(0);

    await expect(
      service.replaceHomepageProductSectionProducts(
        '00000000-0000-4000-8000-000000000001',
        { product_ids: ['00000000-0000-4000-8000-000000000011'] },
      ),
    ).rejects.toThrow('One or more selected products do not exist');

    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('restricts manual product replacement to administrators', () => {
    const roles = new Reflector().get(
      Roles,

      SettingsController.prototype.replaceHomepageProductSectionProducts,
    );

    expect(roles).toEqual([user_role.ADMIN]);
  });

  it('configures an active category as the automatic source', async () => {
    const { service, homepageProductSection, category } = buildService();
    homepageProductSection.update.mockResolvedValue({
      id: '00000000-0000-4000-8000-000000000001',
      selection_mode: 'CATEGORY',
      category_id: '00000000-0000-4000-8000-000000000021',
      category_sort: 'BEST_SELLERS',
      include_descendants: false,
      selected_products: [],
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
      select: { id: true },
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
});
