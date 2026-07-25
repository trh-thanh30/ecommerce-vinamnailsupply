jest.mock('uuid', () => ({
  v4: () => 'mock-uuid',
}));

import { HardDeleteProductVariantUseCase } from '../use-cases/hard-delete-product-variant.use-case';

describe('HardDeleteProductVariantUseCase', () => {
  it('hard deletes a variant and its managed image', async () => {
    const tx = {};
    const repository = {
      findOne: jest.fn().mockResolvedValue({
        id: 'variant-1',
        image_url: 'https://cdn.test/variant.jpg',
      }),
      transaction: jest.fn((callback) => callback(tx)),
      hardDelete: jest.fn().mockResolvedValue(undefined),
    } as any;
    const assetsService = {
      deleteAssetByUrl: jest.fn().mockResolvedValue(undefined),
    } as any;
    const useCase = new HardDeleteProductVariantUseCase(
      repository,
      assetsService,
    );

    await useCase.execute('variant-1');

    expect(repository.hardDelete).toHaveBeenCalledWith('variant-1', tx);
    expect(assetsService.deleteAssetByUrl).toHaveBeenCalledWith(
      'https://cdn.test/variant.jpg',
      expect.any(Object),
    );
  });
});
