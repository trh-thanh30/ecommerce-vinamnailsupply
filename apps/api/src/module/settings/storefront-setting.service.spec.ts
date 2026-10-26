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
    const storefrontSetting = { update: jest.fn().mockResolvedValue({}) };
    const transactionClient = { homepageProductSection, storefrontSetting };
    const prisma = {
      homepageProductSection,
      storefrontSetting,
      $transaction: jest.fn((callback) => callback(transactionClient)),
    };
    const service = new StorefrontSettingService(prisma as never, {} as never);

    return { service, homepageProductSection, storefrontSetting, prisma };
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
});
