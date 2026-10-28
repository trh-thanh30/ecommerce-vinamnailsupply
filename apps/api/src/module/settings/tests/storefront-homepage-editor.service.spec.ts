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
        excluded_product_ids: [],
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

  it('creates, orders, pins, and removes custom sections in the same transaction', async () => {
    const { service, prisma, transactionClient } = buildService();
    const payload = createPayload();
    const customId = '00000000-0000-4000-8000-000000000099';
    const productId = '00000000-0000-4000-8000-000000000011';
    payload.homepage_product_sections.splice(1, 0, {
      id: customId,
      title: 'Featured colours',
      selection_mode: 'MANUAL',
      fallback_strategy: 'NONE',
      category_id: null,
      category_sort: 'LATEST',
      include_descendants: true,
      product_limit: 5,
      is_active: true,
      pinned_product_ids: [productId],
      excluded_product_ids: [],
    });

    prisma.product.count.mockResolvedValue(1);

    await service.save(payload);

    expect(
      transactionClient.homepageProductSection.deleteMany,
    ).toHaveBeenCalledWith({
      where: {
        storefront_setting_id: 'default',
        fallback_strategy: 'NONE',
        id: { notIn: payload.homepage_product_sections.map(({ id }) => id) },
      },
    });
    expect(
      transactionClient.homepageProductSection.upsert,
    ).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        create: expect.objectContaining({
          id: customId,
          key: `custom-${customId}`,
          fallback_strategy: 'NONE',
          position: 1,
          pinned_products: {
            create: [{ product_id: productId, position: 0 }],
          },
        }),
        update: expect.objectContaining({
          pinned_products: {
            deleteMany: {},
            create: [{ product_id: productId, position: 0 }],
          },
        }),
      }),
    );
    expect(prisma.product.count).toHaveBeenCalledWith({
      where: { id: { in: [productId] }, is_deleted: false },
    });
  });

  it('reconciles excluded products with the section in the same transaction', async () => {
    const { service, prisma, transactionClient } = buildService();
    const payload = createPayload();
    const excludedProductId = '00000000-0000-4000-8000-000000000012';
    Object.assign(payload.homepage_product_sections[0]!, {
      excluded_product_ids: [excludedProductId],
    });
    prisma.product.count.mockResolvedValue(1);

    await service.save(payload);

    expect(
      transactionClient.homepageProductSection.upsert,
    ).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        create: expect.objectContaining({
          excluded_products: {
            create: [{ product_id: excludedProductId }],
          },
        }),
        update: expect.objectContaining({
          excluded_products: {
            deleteMany: {},
            create: [{ product_id: excludedProductId }],
          },
        }),
      }),
    );
  });

  it('does not invalidate cache when the database transaction fails', async () => {
    const { service, prisma, cache } = buildService();
    prisma.$transaction.mockRejectedValueOnce(new Error('database failed'));

    await expect(service.save(createPayload())).rejects.toThrow(
      'database failed',
    );
    expect(cache.invalidate).not.toHaveBeenCalled();
  });

  it('rejects changing a protected system fallback', async () => {
    const { service, prisma } = buildService();
    const payload = createPayload();
    payload.homepage_product_sections[0]!.fallback_strategy = 'NONE';

    await expect(service.save(payload)).rejects.toThrow(
      'System homepage section algorithms cannot be changed',
    );
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejects missing products before opening the transaction', async () => {
    const { service, prisma } = buildService();
    const payload = createPayload();
    payload.homepage_product_sections[0]!.pinned_product_ids = [
      '00000000-0000-4000-8000-000000000011',
    ];
    prisma.product.count.mockResolvedValue(0);

    await expect(service.save(payload)).rejects.toThrow(
      'One or more selected products do not exist',
    );
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});
