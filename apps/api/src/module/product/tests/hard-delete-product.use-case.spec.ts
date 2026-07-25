jest.mock('uuid', () => ({
  v4: () => 'mock-uuid',
}));

import { HardDeleteProductUseCase } from '../use-cases/hard-delete-product.use-case';

describe('HardDeleteProductUseCase', () => {
  it('hard deletes product relations and managed images', async () => {
    const tx = {};
    const repository = {
      findHardDeleteContext: jest.fn().mockResolvedValue({
        id: 'product-1',
        images: ['https://cdn.test/product.jpg'],
        variants: [
          { image_url: 'https://cdn.test/variant.jpg' },
          { image_url: null },
        ],
        reviews: [{ images: ['https://cdn.test/review.jpg'] }],
      }),
      transaction: jest.fn((callback) => callback(tx)),
      hardDelete: jest.fn().mockResolvedValue(undefined),
    } as any;
    const assetsService = {
      deleteAssetByUrl: jest.fn().mockResolvedValue(undefined),
    } as any;
    const useCase = new HardDeleteProductUseCase(repository, assetsService);

    await useCase.execute('product-1');

    expect(repository.hardDelete).toHaveBeenCalledWith('product-1', tx);
    expect(assetsService.deleteAssetByUrl).toHaveBeenCalledTimes(3);
    expect(assetsService.deleteAssetByUrl).toHaveBeenCalledWith(
      'https://cdn.test/product.jpg',
      expect.any(Object),
    );
    expect(assetsService.deleteAssetByUrl).toHaveBeenCalledWith(
      'https://cdn.test/variant.jpg',
      expect.any(Object),
    );
    expect(assetsService.deleteAssetByUrl).toHaveBeenCalledWith(
      'https://cdn.test/review.jpg',
      expect.any(Object),
    );
  });

  it('rejects an unknown product without deleting anything', async () => {
    const repository = {
      findHardDeleteContext: jest.fn().mockResolvedValue(null),
      transaction: jest.fn(),
      hardDelete: jest.fn(),
    } as any;
    const assetsService = { deleteAssetByUrl: jest.fn() } as any;
    const useCase = new HardDeleteProductUseCase(repository, assetsService);

    await expect(useCase.execute('missing')).rejects.toThrow(
      'Product not found',
    );
    expect(repository.transaction).not.toHaveBeenCalled();
    expect(assetsService.deleteAssetByUrl).not.toHaveBeenCalled();
  });

  it('hard deletes every requested product through the same cleanup flow', async () => {
    const repository = {
      findHardDeleteContext: jest.fn().mockImplementation((id) => ({
        id,
        images: [],
        variants: [],
        reviews: [],
      })),
      transaction: jest.fn((callback) => callback({})),
      hardDelete: jest.fn().mockResolvedValue(undefined),
    } as any;
    const assetsService = {
      deleteAssetByUrl: jest.fn().mockResolvedValue(undefined),
    } as any;
    const useCase = new HardDeleteProductUseCase(repository, assetsService);

    await expect(useCase.executeMany(['product-1', 'product-2'])).resolves.toBe(
      2,
    );
    expect(repository.hardDelete).toHaveBeenNthCalledWith(
      1,
      'product-1',
      expect.any(Object),
    );
    expect(repository.hardDelete).toHaveBeenNthCalledWith(
      2,
      'product-2',
      expect.any(Object),
    );
  });
});
