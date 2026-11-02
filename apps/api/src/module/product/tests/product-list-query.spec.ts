import { resolveProductListWhere } from '../use-cases/product-list-query';

describe('resolveProductListWhere category descendants', () => {
  const repository = {
    findAllDescendantCategoryIds: jest.fn(),
  };

  beforeEach(() => jest.clearAllMocks());

  it('expands category filters to descendants by default', async () => {
    repository.findAllDescendantCategoryIds.mockResolvedValue([
      'category-parent',
      'category-child',
    ]);

    await expect(
      resolveProductListWhere(
        repository,
        { category_id: 'category-parent', include_descendants: true },
        null,
      ),
    ).resolves.toEqual(
      expect.objectContaining({
        category_id: { in: ['category-parent', 'category-child'] },
      }),
    );
  });

  it('keeps an exact category filter when descendants are disabled', async () => {
    await expect(
      resolveProductListWhere(
        repository,
        { category_id: 'category-child', include_descendants: false },
        null,
      ),
    ).resolves.toEqual(
      expect.objectContaining({ category_id: 'category-child' }),
    );

    expect(repository.findAllDescendantCategoryIds).not.toHaveBeenCalled();
  });

  it('translates a tag name into an exact case-insensitive relation filter', async () => {
    await expect(
      resolveProductListWhere(repository, { tag_name: ' Gel Polish ' }, null),
    ).resolves.toEqual(
      expect.objectContaining({
        AND: [
          {
            tags: {
              some: {
                name: { equals: 'Gel Polish', mode: 'insensitive' },
              },
            },
          },
        ],
      }),
    );
  });
});
