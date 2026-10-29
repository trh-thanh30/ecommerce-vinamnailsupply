jest.mock('uuid', () => ({
  v4: () => 'mock-uuid',
}));

import { HardDeleteCategoryUseCase } from '../use-cases/hard-delete-category.use-case';

describe('HardDeleteCategoryUseCase', () => {
  it('hard deletes an empty category and its managed thumbnail and banner', async () => {
    const repository = {
      countAllChildren: jest.fn().mockResolvedValue(0),
      findAllProductIds: jest.fn().mockResolvedValue([]),
      hardDelete: jest.fn().mockResolvedValue(undefined),
    } as any;
    const rules = {
      ensureActiveCategoryExists: jest.fn().mockResolvedValue({
        id: 'category-1',
        image_url: 'https://cdn.test/category.jpg',
        banner_url: 'https://cdn.test/banner.jpg',
      }),
    } as any;
    const assetsService = {
      deleteAssetByUrl: jest.fn().mockResolvedValue(undefined),
    } as any;
    const useCase = new HardDeleteCategoryUseCase(
      repository,
      rules,
      assetsService,
      { executeMany: jest.fn() } as any,
    );

    await useCase.execute('category-1');

    expect(repository.hardDelete).toHaveBeenCalledWith('category-1');
    expect(assetsService.deleteAssetByUrl).toHaveBeenCalledWith(
      'https://cdn.test/category.jpg',
      expect.any(Object),
    );
    expect(assetsService.deleteAssetByUrl).toHaveBeenCalledWith(
      'https://cdn.test/banner.jpg',
      expect.any(Object),
    );
    expect(assetsService.deleteAssetByUrl).toHaveBeenCalledTimes(2);
  });

  it('hard deletes every product before deleting the category', async () => {
    const repository = {
      countAllChildren: jest.fn().mockResolvedValue(0),
      findAllProductIds: jest
        .fn()
        .mockResolvedValue([{ id: 'product-1' }, { id: 'product-2' }]),
      hardDelete: jest.fn().mockResolvedValue(undefined),
    } as any;
    const hardDeleteProduct = {
      executeMany: jest.fn().mockResolvedValue(2),
    } as any;
    const useCase = new HardDeleteCategoryUseCase(
      repository,
      {
        ensureActiveCategoryExists: jest.fn().mockResolvedValue({
          id: 'category-1',
        }),
      } as any,
      { deleteAssetByUrl: jest.fn() } as any,
      hardDeleteProduct,
    );

    await useCase.execute('category-1');

    expect(hardDeleteProduct.executeMany).toHaveBeenCalledWith([
      'product-1',
      'product-2',
    ]);
    expect(repository.hardDelete).toHaveBeenCalledWith('category-1');
    expect(
      hardDeleteProduct.executeMany.mock.invocationCallOrder[0],
    ).toBeLessThan(repository.hardDelete.mock.invocationCallOrder[0]);
  });

  it('does not delete products when the category has subcategories', async () => {
    const repository = {
      countAllChildren: jest.fn().mockResolvedValue(1),
      findAllProductIds: jest.fn(),
      hardDelete: jest.fn(),
    } as any;
    const hardDeleteProduct = { executeMany: jest.fn() } as any;
    const useCase = new HardDeleteCategoryUseCase(
      repository,
      {
        ensureActiveCategoryExists: jest.fn().mockResolvedValue({
          id: 'category-1',
        }),
      } as any,
      { deleteAssetByUrl: jest.fn() } as any,
      hardDeleteProduct,
    );

    await expect(useCase.execute('category-1')).rejects.toThrow(
      'Cannot delete category that has subcategories',
    );
    expect(hardDeleteProduct.executeMany).not.toHaveBeenCalled();
    expect(repository.hardDelete).not.toHaveBeenCalled();
  });
});
