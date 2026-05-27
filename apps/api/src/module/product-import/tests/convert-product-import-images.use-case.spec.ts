jest.mock('app/module/assets/assets.service', () => ({
  AssetsService: class AssetsService {},
}));

import { ConvertProductImportImagesUseCase } from '../use-cases/convert-product-import-images.use-case';

function draftItem() {
  return {
    key: 'item-1',
    product: {
      name: 'Product',
      images: [
        'https://remote.test/image-a.jpg',
        'http://localhost:3000/cdn/products/existing.jpg',
      ],
      tags: [],
    },
    variants: [
      {
        key: 'variant-1',
        name: 'Variant',
        image_url: 'https://remote.test/variant.jpg',
        attributes: {},
        is_active: true,
      },
    ],
  } as any;
}

describe('ConvertProductImportImagesUseCase', () => {
  it('uploads remote product and variant images to site CDN', async () => {
    const assetsService = {
      isManagedPublicUrl: jest
        .fn()
        .mockImplementation((url: string) => url.includes('/cdn/')),
      uploadRemoteImage: jest
        .fn()
        .mockResolvedValueOnce({
          url: 'http://localhost:3000/cdn/imported/product.jpg',
        })
        .mockResolvedValueOnce({
          url: 'http://localhost:3000/cdn/imported/variant.jpg',
        }),
    };
    const useCase = new ConvertProductImportImagesUseCase(assetsService as any);

    const result = await useCase.execute(draftItem());

    expect(assetsService.uploadRemoteImage).toHaveBeenCalledTimes(2);
    expect(result.item.product.images).toEqual([
      'http://localhost:3000/cdn/imported/product.jpg',
      'http://localhost:3000/cdn/products/existing.jpg',
    ]);
    expect(result.item.variants[0].image_url).toBe(
      'http://localhost:3000/cdn/imported/variant.jpg',
    );
    expect(result.issues).toEqual([]);
  });

  it('drops failed remote images and records warning issues', async () => {
    const assetsService = {
      isManagedPublicUrl: jest
        .fn()
        .mockImplementation((url: string) => url.includes('/cdn/')),
      uploadRemoteImage: jest
        .fn()
        .mockRejectedValue(new Error('download failed')),
    };
    const useCase = new ConvertProductImportImagesUseCase(assetsService as any);

    const result = await useCase.execute(draftItem());

    expect(result.item.product.images).toEqual([
      'http://localhost:3000/cdn/products/existing.jpg',
    ]);
    expect(result.item.variants[0].image_url).toBeUndefined();
    expect(result.issues).toEqual([
      expect.objectContaining({ code: 'image_download_failed' }),
      expect.objectContaining({ code: 'image_download_failed' }),
    ]);
  });
});
