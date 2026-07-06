import { BadRequestException } from '@nestjs/common';
import { UpdateProductImportCategoryMappingUseCase } from '../use-cases/update-product-import-category-mapping.use-case';

function item(key: string, categoryPath: string, status = 'error') {
  return {
    key,
    row_numbers: [2],
    selected: false,
    status,
    product: {
      name: `Product ${key}`,
      category_path: categoryPath,
      images: [],
      tags: [],
    },
    variants: [],
    errors:
      status === 'error'
        ? [{ level: 'error', code: 'category_path_mismatch' }]
        : [],
    warnings: [],
  };
}

describe('UpdateProductImportCategoryMappingUseCase', () => {
  function buildUseCase() {
    const session = {
      id: 'session-id',
      status: 'ready',
      rows: [],
      items: [
        item(
          'item-1',
          'CND Acrylic Sculpting Powder | Coloured Acrylic Powders',
        ),
        item(
          'item-2',
          'cnd acrylic sculpting powder > coloured acrylic powders',
        ),
        item('item-3', 'Nail Brushes'),
        {
          ...item(
            'item-4',
            'CND Acrylic Sculpting Powder | Coloured Acrylic Powders',
            'warning',
          ),
          manually_edited: true,
          resolved_error: true,
          product: {
            ...item(
              'item-4',
              'CND Acrylic Sculpting Powder | Coloured Acrylic Powders',
              'warning',
            ).product,
            category_id: 'previous-manual-category-id',
          },
        },
      ],
    };
    const mapper = {
      summarize: jest.fn().mockReturnValue({ selected_products: 0 }),
    };
    const validator = {
      validate: jest.fn((items: typeof session.items) =>
        Promise.resolve(
          items.map((draft) =>
            draft?.product?.category_id
              ? {
                  ...draft,
                  status: 'warning',
                  errors: [],
                  warnings: [{ level: 'warning', code: 'existing_product' }],
                }
              : draft,
          ),
        ),
      ),
    };
    const sessionRepository = {
      getSession: jest.fn().mockResolvedValue(session),
      saveSession: jest.fn(),
    };
    const catalogRepository = {
      findCategoryById: jest.fn().mockResolvedValue({
        id: '16c61c8e-7db0-468d-a16a-0a3b1744fcc9',
        name: 'Coloured Acrylic Powders',
      }),
    };
    const useCase = new UpdateProductImportCategoryMappingUseCase(
      mapper as any,
      validator as any,
      sessionRepository as any,
      catalogRepository as any,
    );

    return {
      useCase,
      mapper,
      validator,
      sessionRepository,
      catalogRepository,
    };
  }

  it('maps every item with the same normalized source path and revalidates once', async () => {
    const { useCase, validator, sessionRepository } = buildUseCase();

    const updated = await useCase.execute('session-id', {
      source_path: 'CND Acrylic Sculpting Powder | Coloured Acrylic Powders',
      category_id: '16c61c8e-7db0-468d-a16a-0a3b1744fcc9',
    });

    expect(validator.validate).toHaveBeenCalledTimes(1);
    expect(updated.items[0]).toEqual(
      expect.objectContaining({
        manually_edited: true,
        resolved_error: true,
        status: 'warning',
        product: expect.objectContaining({
          category_id: '16c61c8e-7db0-468d-a16a-0a3b1744fcc9',
          category_path:
            'CND Acrylic Sculpting Powder | Coloured Acrylic Powders',
        }),
      }),
    );
    expect(updated.items[1]).toEqual(
      expect.objectContaining({
        manually_edited: true,
        resolved_error: true,
      }),
    );
    expect(updated.items[2].product.category_id).toBeUndefined();
    expect(updated.items[3].product.category_id).toBe(
      'previous-manual-category-id',
    );
    expect(sessionRepository.saveSession).toHaveBeenCalled();
  });

  it('rejects a category that no longer exists', async () => {
    const { useCase, catalogRepository } = buildUseCase();
    catalogRepository.findCategoryById.mockResolvedValueOnce(null);

    await expect(
      useCase.execute('session-id', {
        source_path: 'Nail Brushes',
        category_id: '16c61c8e-7db0-468d-a16a-0a3b1744fcc9',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects updates after the session leaves ready state', async () => {
    const { useCase, sessionRepository } = buildUseCase();
    sessionRepository.getSession.mockResolvedValueOnce({
      status: 'committing',
    });

    await expect(
      useCase.execute('session-id', {
        source_path: 'Nail Brushes',
        category_id: '16c61c8e-7db0-468d-a16a-0a3b1744fcc9',
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
