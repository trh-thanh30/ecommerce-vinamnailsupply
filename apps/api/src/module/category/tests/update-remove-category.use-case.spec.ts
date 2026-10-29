import { RemoveCategoryUseCase } from '../use-cases/remove-category.use-case';
import { UpdateCategoryUseCase } from '../use-cases/update-category.use-case';

describe('UpdateCategoryUseCase', () => {
  it('validates parent and child moves before updating relationships', async () => {
    const repository = {
      update: jest.fn().mockResolvedValue({ id: 'category-1' }),
      updateMany: jest.fn().mockResolvedValue({ count: 0 }),
    } as any;
    const rules = {
      ensureActiveCategoryExists: jest
        .fn()
        .mockResolvedValueOnce({ id: 'category-1' })
        .mockResolvedValueOnce({ id: 'category-1', parent_id: 'old-parent' }),
      ensureNotOwnParent: jest.fn(),
      ensureParentExists: jest.fn().mockResolvedValue({ id: 'parent-1' }),
      ensureNoCircularReference: jest.fn().mockResolvedValue(undefined),
      ensureChildCanMoveToCategory: jest.fn().mockResolvedValue(undefined),
    } as any;
    const useCase = new UpdateCategoryUseCase(repository, rules);

    await useCase.execute('category-1', {
      name: 'Updated',
      parent_id: 'parent-1',
      banner_url: null,
      child_ids: ['child-1'],
    } as any);

    expect(rules.ensureNotOwnParent).toHaveBeenCalledWith(
      'category-1',
      'parent-1',
    );
    expect(repository.update).toHaveBeenCalledWith('category-1', {
      name: 'Updated',
      parent_id: 'parent-1',
      banner_url: null,
    });
    expect(repository.updateMany).toHaveBeenCalledWith(
      { id: { in: ['child-1'] } },
      { parent_id: 'category-1' },
    );
    expect(repository.updateMany).toHaveBeenCalledWith(
      { parent_id: 'category-1', id: { notIn: ['child-1'] } },
      { parent_id: null },
    );
  });
});

describe('RemoveCategoryUseCase', () => {
  it('soft deletes a category that still contains products', async () => {
    const rules = {
      ensureActiveCategoryExists: jest.fn().mockResolvedValue({
        id: 'category-1',
        name: 'Category',
        slug: 'category',
      }),
    } as any;
    const repository = {
      countProducts: jest.fn().mockResolvedValue(1),
      countChildren: jest.fn().mockResolvedValue(0),
      update: jest.fn().mockResolvedValue({}),
    } as any;

    await new RemoveCategoryUseCase(repository, rules).execute('category-1');

    expect(repository.update).toHaveBeenCalledWith(
      'category-1',
      expect.objectContaining({ is_deleted: true }),
    );
    expect(repository.countProducts).not.toHaveBeenCalled();
  });

  it('blocks deleting categories that still contain children', async () => {
    const rules = {
      ensureActiveCategoryExists: jest.fn().mockResolvedValue({
        id: 'category-1',
        name: 'Category',
        slug: 'category',
      }),
    } as any;

    await expect(
      new RemoveCategoryUseCase(
        {
          countProducts: jest.fn().mockResolvedValue(0),
          countChildren: jest.fn().mockResolvedValue(1),
          update: jest.fn(),
        } as any,
        rules,
      ).execute('category-1'),
    ).rejects.toThrow('Cannot delete category that has subcategories');
  });

  it('soft deletes an empty category', async () => {
    const repository = {
      countProducts: jest.fn().mockResolvedValue(0),
      countChildren: jest.fn().mockResolvedValue(0),
      update: jest.fn().mockResolvedValue({}),
    } as any;
    const useCase = new RemoveCategoryUseCase(repository, {
      ensureActiveCategoryExists: jest.fn().mockResolvedValue({
        id: 'category-1',
        name: 'Category',
        slug: 'category',
      }),
    } as any);

    await useCase.execute('category-1');

    expect(repository.update).toHaveBeenCalledWith(
      'category-1',
      expect.objectContaining({
        is_deleted: true,
        name: expect.stringContaining('Category_deleted_'),
        slug: expect.stringContaining('category-deleted-'),
      }),
    );
  });
});
