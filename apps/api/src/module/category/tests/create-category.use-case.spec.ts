import { CreateCategoryUseCase } from '../use-cases/create-category.use-case';

function makeRepository(overrides: Record<string, unknown> = {}) {
  return {
    findExistingByName: jest.fn().mockResolvedValue(null),
    findBySlugValue: jest.fn().mockResolvedValue(null),
    create: jest
      .fn()
      .mockResolvedValue({ id: 'category-1', name: 'New Category' }),
    updateMany: jest.fn().mockResolvedValue({ count: 0 }),
    ...overrides,
  } as any;
}

describe('CreateCategoryUseCase', () => {
  it('rejects duplicate name and duplicate generated slug', async () => {
    await expect(
      new CreateCategoryUseCase(
        makeRepository({
          findExistingByName: jest.fn().mockResolvedValue({ id: 'existing' }),
        }),
        {} as any,
      ).execute({ name: 'New Category' } as any),
    ).rejects.toThrow('Category with name "New Category" already exists');

    await expect(
      new CreateCategoryUseCase(
        makeRepository({
          findBySlugValue: jest.fn().mockResolvedValue({ id: 'existing' }),
        }),
        {} as any,
      ).execute({ name: 'New Category' } as any),
    ).rejects.toThrow('Category with slug "new-category" already exists');
  });

  it('creates category with generated slug and assigns children', async () => {
    const repository = makeRepository();
    const rules = {
      ensureParentExists: jest.fn().mockResolvedValue({ id: 'parent-1' }),
      ensureNoCircularReference: jest.fn().mockResolvedValue(undefined),
      ensureChildIsNotSibling: jest.fn().mockResolvedValue(undefined),
    } as any;
    const useCase = new CreateCategoryUseCase(repository, rules);

    await expect(
      useCase.execute({
        name: 'New Category',
        parent_id: 'parent-1',
        image_url: 'https://cdn.test/thumbnail.jpg',
        banner_url: 'https://cdn.test/banner.jpg',
        child_ids: ['child-1', 'child-2'],
      } as any),
    ).resolves.toEqual({ id: 'category-1', name: 'New Category' });

    expect(rules.ensureParentExists).toHaveBeenCalledWith('parent-1');
    expect(repository.create).toHaveBeenCalledWith({
      name: 'New Category',
      parent_id: 'parent-1',
      image_url: 'https://cdn.test/thumbnail.jpg',
      banner_url: 'https://cdn.test/banner.jpg',
      slug: 'new-category',
    });
    expect(repository.updateMany).toHaveBeenCalledWith(
      { id: { in: ['child-1', 'child-2'] } },
      { parent_id: 'category-1' },
    );
  });
});
