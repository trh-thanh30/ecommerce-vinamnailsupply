jest.mock('uuid', () => ({
  v4: () => 'mock-uuid',
}));

import { RemoveReviewUseCase } from '../use-cases/remove-review.use-case';

describe('RemoveReviewUseCase asset cleanup', () => {
  it('hard deletes the review and all managed review images', async () => {
    const tx = {};
    const repository = {
      findById: jest.fn().mockResolvedValue({
        id: 'review-1',
        product_id: 'product-1',
        is_approved: true,
        images: [
          'https://cdn.test/review-1.jpg',
          'https://cdn.test/review-2.jpg',
        ],
      }),
      transaction: jest.fn((callback) => callback(tx)),
      delete: jest.fn().mockResolvedValue({ id: 'review-1' }),
    } as any;
    const syncStats = {
      execute: jest.fn().mockResolvedValue(undefined),
    } as any;
    const assetsService = {
      deleteAssetByUrl: jest.fn().mockResolvedValue(undefined),
    } as any;
    const useCase = new RemoveReviewUseCase(
      repository,
      syncStats,
      assetsService,
    );

    await useCase.execute('review-1');

    expect(repository.delete).toHaveBeenCalledWith('review-1', tx);
    expect(syncStats.execute).toHaveBeenCalledWith('product-1', tx);
    expect(assetsService.deleteAssetByUrl).toHaveBeenCalledTimes(2);
  });
});
