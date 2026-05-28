import { CategoryBusinessRules } from '../use-cases/category-business-rules';

function makeRepository(overrides: Record<string, unknown> = {}) {
  return {
    findById: jest.fn().mockResolvedValue({ id: 'category-1' }),
    findChildParentInfo: jest.fn().mockResolvedValue(null),
    ...overrides,
  } as any;
}

describe('CategoryBusinessRules', () => {
  it('requires active categories and parents to exist', async () => {
    const repository = makeRepository({
      findById: jest.fn().mockResolvedValue({ id: 'category-1' }),
    });
    const rules = new CategoryBusinessRules(repository);

    await expect(
      rules.ensureActiveCategoryExists('category-1'),
    ).resolves.toEqual({ id: 'category-1' });

    repository.findById.mockResolvedValueOnce({
      id: 'category-1',
      is_deleted: true,
    });
    await expect(
      rules.ensureActiveCategoryExists('category-1'),
    ).rejects.toThrow('Category not found');

    repository.findById.mockResolvedValueOnce(null);
    await expect(rules.ensureParentExists('parent-1')).rejects.toThrow(
      'Parent category not found',
    );
  });

  it('rejects own parent and own child relationships', () => {
    const rules = new CategoryBusinessRules(makeRepository());

    expect(() => rules.ensureNotOwnParent('category-1', 'category-1')).toThrow(
      'A category cannot be its own parent',
    );
    expect(() => rules.ensureNotOwnChild('category-1', 'category-1')).toThrow(
      'A category cannot be its own child',
    );
  });

  it('detects circular parent references up the ancestor chain', async () => {
    const repository = makeRepository({
      findById: jest
        .fn()
        .mockResolvedValueOnce({ id: 'parent-1', parent_id: 'category-1' }),
    });
    const rules = new CategoryBusinessRules(repository);

    await expect(
      rules.ensureNoCircularReference('category-1', 'parent-1'),
    ).rejects.toThrow('Circular parent-child relationship detected');
  });

  it('rejects moving a sibling as a child', async () => {
    const repository = makeRepository({
      findChildParentInfo: jest
        .fn()
        .mockResolvedValue({
          id: 'child-1',
          name: 'Child',
          parent_id: 'parent-1',
        }),
    });
    const rules = new CategoryBusinessRules(repository);

    await expect(
      rules.ensureChildIsNotSibling('child-1', 'parent-1'),
    ).rejects.toThrow(
      'Category "Child" is already a sibling and cannot be a child',
    );

    await expect(
      rules.ensureChildCanMoveToCategory('child-1', 'category-1', 'parent-1'),
    ).rejects.toThrow(
      'Category "Child" is a sibling and cannot be assigned as a child',
    );
  });
});
