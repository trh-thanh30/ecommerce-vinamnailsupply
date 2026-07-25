jest.mock('uuid', () => ({
  v4: () => 'mock-uuid',
}));

import { HardDeleteCategoryUseCase } from '../use-cases/hard-delete-category.use-case';

describe('HardDeleteCategoryUseCase', () => {
  it('hard deletes an empty category and its managed image', async () => {
    const repository = {
      countAllProducts: jest.fn().mockResolvedValue(0),
      countAllChildren: jest.fn().mockResolvedValue(0),
      hardDelete: jest.fn().mockResolvedValue(undefined),
    } as any;
    const rules = {
      ensureActiveCategoryExists: jest.fn().mockResolvedValue({
        id: 'category-1',
        image_url: 'https://cdn.test/category.jpg',
      }),
    } as any;
    const assetsService = {
      deleteAssetByUrl: jest.fn().mockResolvedValue(undefined),
    } as any;
    const useCase = new HardDeleteCategoryUseCase(
      repository,
      rules,
      assetsService,
    );

    await useCase.execute('category-1');

    expect(repository.hardDelete).toHaveBeenCalledWith('category-1');
    expect(assetsService.deleteAssetByUrl).toHaveBeenCalledWith(
      'https://cdn.test/category.jpg',
      expect.any(Object),
    );
  });

  it('checks soft-deleted children and products before hard deleting', async () => {
    const repository = {
      countAllProducts: jest.fn().mockResolvedValue(1),
      countAllChildren: jest.fn(),
      hardDelete: jest.fn(),
    } as any;
    const useCase = new HardDeleteCategoryUseCase(
      repository,
      {
        ensureActiveCategoryExists: jest.fn().mockResolvedValue({
          id: 'category-1',
        }),
      } as any,
      { deleteAssetByUrl: jest.fn() } as any,
    );

    await expect(useCase.execute('category-1')).rejects.toThrow(
      'Cannot delete category that contains products',
    );
    expect(repository.hardDelete).not.toHaveBeenCalled();
  });
});
