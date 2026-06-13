import { BadRequestException } from '@nestjs/common';
import { CommitCategoryImportUseCase } from '../use-cases/commit-category-import.use-case';

function item(overrides: Record<string, unknown> = {}) {
  return {
    key: 'item-1',
    row_number: 2,
    selected: true,
    status: 'valid',
    category: {
      name: 'Gel Polish',
      slug: 'gel-polish',
      parent_path: 'Nails',
      sort_order: 10,
      is_active: true,
    },
    errors: [],
    warnings: [],
    ...overrides,
  };
}

function session(overrides: Record<string, unknown> = {}) {
  return {
    id: 'session-id',
    file_name: 'categories.xlsx',
    raw_file_name: 'raw-categories.xlsx',
    created_at: '2026-06-05T00:00:00.000Z',
    updated_at: '2026-06-05T00:00:00.000Z',
    status: 'ready',
    progress: 100,
    headers: [],
    mapping: {},
    rows: [],
    items: [item()],
    summary: {
      total_rows: 1,
      total_categories: 1,
      selected_categories: 1,
      valid_categories: 1,
      warning_categories: 0,
      error_categories: 0,
    },
    ...overrides,
  };
}

function buildUseCase(currentSession = session()) {
  const sessionRepository = {
    getSession: jest.fn().mockResolvedValue(currentSession),
    saveSession: jest.fn(),
  };
  const catalogRepository = {
    pathDepth: jest.fn().mockReturnValue(1),
    findExistingCategory: jest.fn().mockResolvedValue(null),
    findCategoryByPath: jest.fn().mockResolvedValue({ id: 'parent-id' }),
    ensureParentPath: jest.fn().mockResolvedValue('created-parent-id'),
    createCategory: jest.fn().mockResolvedValue({ id: 'category-id' }),
    updateCategory: jest.fn().mockResolvedValue({ id: 'category-id' }),
  };

  return {
    useCase: new CommitCategoryImportUseCase(
      sessionRepository as any,
      catalogRepository as any,
    ),
    sessionRepository,
    catalogRepository,
  };
}

describe('CommitCategoryImportUseCase', () => {
  it('requires a ready category import session', async () => {
    const { useCase } = buildUseCase(session({ status: 'processing' }));

    await expect(
      useCase.execute('session-id', {
        selected_item_keys: ['item-1'],
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('creates selected categories through the catalog repository', async () => {
    const { useCase, sessionRepository, catalogRepository } = buildUseCase();

    const result = await useCase.execute('session-id', {
      selected_item_keys: ['item-1'],
      mode: 'create_only',
      create_missing_parents: true,
    });

    expect(catalogRepository.findCategoryByPath).toHaveBeenCalledWith('Nails');
    expect(catalogRepository.createCategory).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Gel Polish',
        slug: 'gel-polish',
        parent_id: 'parent-id',
        sort_order: 10,
        is_active: true,
      }),
    );
    expect(sessionRepository.saveSession).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'committed',
        commit_result: expect.objectContaining({ created: 1, failed: 0 }),
      }),
    );
    expect(result.commit_result).toMatchObject({ created: 1, failed: 0 });
  });

  it('updates existing categories in upsert mode', async () => {
    const { useCase, catalogRepository } = buildUseCase();
    catalogRepository.findExistingCategory.mockResolvedValueOnce({
      id: 'existing-category-id',
    });

    const result = await useCase.execute('session-id', {
      selected_item_keys: ['item-1'],
      mode: 'upsert',
      create_missing_parents: true,
    });

    expect(catalogRepository.updateCategory).toHaveBeenCalledWith(
      'existing-category-id',
      expect.objectContaining({ name: 'Gel Polish' }),
    );
    expect(catalogRepository.createCategory).not.toHaveBeenCalled();
    expect(result.commit_result).toMatchObject({ updated: 1, failed: 0 });
  });

  it('preserves an existing category image when upsert import has no image_url value', async () => {
    const { useCase, catalogRepository } = buildUseCase();
    catalogRepository.findExistingCategory.mockResolvedValueOnce({
      id: 'existing-category-id',
    });

    await useCase.execute('session-id', {
      selected_item_keys: ['item-1'],
      mode: 'upsert',
      create_missing_parents: true,
    });

    expect(catalogRepository.updateCategory).toHaveBeenCalledWith(
      'existing-category-id',
      expect.not.objectContaining({ image_url: expect.anything() }),
    );
  });

  it('updates an existing category image when upsert import includes image_url', async () => {
    const currentSession = session({
      items: [
        item({
          category: {
            name: 'Gel Polish',
            slug: 'gel-polish',
            parent_path: 'Nails',
            image_url: 'https://example.com/new-category.jpg',
            sort_order: 10,
            is_active: true,
          },
        }),
      ],
    });
    const { useCase, catalogRepository } = buildUseCase(currentSession);
    catalogRepository.findExistingCategory.mockResolvedValueOnce({
      id: 'existing-category-id',
    });

    await useCase.execute('session-id', {
      selected_item_keys: ['item-1'],
      mode: 'upsert',
      create_missing_parents: true,
    });

    expect(catalogRepository.updateCategory).toHaveBeenCalledWith(
      'existing-category-id',
      expect.objectContaining({
        image_url: 'https://example.com/new-category.jpg',
      }),
    );
  });

  it('keeps the session ready and reports an issue when a parent is missing', async () => {
    const { useCase, catalogRepository } = buildUseCase();
    catalogRepository.findCategoryByPath.mockResolvedValueOnce(null);

    const result = await useCase.execute('session-id', {
      selected_item_keys: ['item-1'],
      mode: 'create_only',
      create_missing_parents: false,
    });

    expect(catalogRepository.ensureParentPath).not.toHaveBeenCalled();
    expect(catalogRepository.createCategory).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      status: 'ready',
      commit_result: {
        created: 0,
        updated: 0,
        skipped: 0,
        failed: 1,
        issues: [expect.objectContaining({ code: 'missing_parent' })],
      },
    });
  });
});
