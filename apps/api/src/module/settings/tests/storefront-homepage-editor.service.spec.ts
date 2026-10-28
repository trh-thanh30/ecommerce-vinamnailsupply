import { DEFAULT_HOMEPAGE_PRODUCT_SECTIONS } from '@repo/shared/core';
import type { SaveStorefrontHomepageDto } from '../dto/storefront-setting.dto';
import { StorefrontHomepageEditorService } from '../services/storefront-homepage-editor.service';

jest.mock('app/module/assets/assets.service', () => ({
  AssetsService: class AssetsService {},
}));

describe('StorefrontHomepageEditorService', () => {
  const createPayload = (): SaveStorefrontHomepageDto => ({
    homepage_product_sections: DEFAULT_HOMEPAGE_PRODUCT_SECTIONS.map(
      (section, position) => ({
        id: section.id,
        title: section.title,
        selection_mode: section.selection_mode,
        fallback_strategy: section.fallback_strategy,
        category_id: null,
        category_sort: section.category_sort,
        include_descendants: section.include_descendants,
        product_limit: 10 + position,
        is_active: true,
        pinned_product_ids: [],
      }),
    ),
  });

  function buildService() {
    const transactionClient = {
      storefrontSetting: { upsert: jest.fn().mockResolvedValue({}) },
      homepageProductSection: {
        deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
        upsert: jest.fn().mockResolvedValue({}),
      },
    };
    const prisma = {
      category: { count: jest.fn().mockResolvedValue(0) },
      product: { count: jest.fn().mockResolvedValue(0) },
      $transaction: jest.fn(
        (callback: (tx: typeof transactionClient) => Promise<void>) =>
          callback(transactionClient),
      ),
    };
    const setting = {
      id: 'default',
      hero_banners: [],
      campaign_banners: [],
      mini_banners: [],
      homepage_product_sections: DEFAULT_HOMEPAGE_PRODUCT_SECTIONS,
    };
    const reader = { getSetting: jest.fn().mockResolvedValue(setting) };
    const banners = {
      deleteRemovedAssets: jest.fn().mockResolvedValue(undefined),
    };
    const cache = { invalidate: jest.fn().mockResolvedValue(undefined) };
    const service = new StorefrontHomepageEditorService(
      prisma as never,
      reader as never,
      banners as never,
      cache as never,
    );

    return { service, prisma, transactionClient, reader, banners, cache };
  }

  it('reconciles all sections atomically and invalidates cache once', async () => {
    const { service, prisma, transactionClient, reader, cache } =
      buildService();
    const payload = createPayload();

    await expect(service.save(payload)).resolves.toEqual(
      expect.objectContaining({ id: 'default' }),
    );

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(transactionClient.storefrontSetting.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: expect.objectContaining({
          home_most_viewed_limit: 10,
          home_latest_products_limit: 11,
          home_best_sellers_limit: 12,
        }),
      }),
    );
    expect(
      transactionClient.homepageProductSection.upsert,
    ).toHaveBeenCalledTimes(3);
    expect(cache.invalidate).toHaveBeenCalledTimes(1);
    expect(reader.getSetting).toHaveBeenCalledTimes(2);
  });

  it('rejects removal of a protected system section before writing', async () => {
    const { service, prisma, cache } = buildService();
    const payload = createPayload();
    payload.homepage_product_sections.pop();

    await expect(service.save(payload)).rejects.toThrow(
      'System homepage sections cannot be removed',
    );
    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(cache.invalidate).not.toHaveBeenCalled();
  });
});
