import { BadRequestException } from '@nestjs/common';
import { UpdateProductImportItemUseCase } from '../use-cases/update-product-import-item.use-case';

function buildUseCase(sessionOverrides: Record<string, unknown> = {}) {
  const mapper = {
    summarize: jest.fn().mockReturnValue({ selected_products: 1 }),
  };
  const assignSkus = {
    execute: jest.fn((items) => Promise.resolve(items)),
  };
  const validator = {
    validate: jest.fn((items) =>
      Promise.resolve(
        items.map((item: any) => ({
          ...item,
          status: 'valid',
          errors: [],
          warnings: [],
        })),
      ),
    ),
  };
  const repository = {
    getSession: jest.fn().mockResolvedValue({
      id: 'session-id',
      status: 'ready',
      rows: [],
      items: [
        {
          key: 'item-1',
          selected: true,
          product: {
            name: 'Old Name',
            sku: 'OLD-SKU',
            images: [],
            tags: [],
          },
          variants: [],
        },
      ],
      ...sessionOverrides,
    }),
    saveSession: jest.fn(),
  };

  const useCase = new UpdateProductImportItemUseCase(
    mapper as any,
    assignSkus as any,
    validator as any,
    repository as any,
  );

  return { useCase, mapper, assignSkus, validator, repository };
}

describe('UpdateProductImportItemUseCase', () => {
  it('rejects updates before session is ready', async () => {
    const { useCase } = buildUseCase({ status: 'processing' });

    await expect(useCase.execute('session-id', 'item-1', {})).rejects.toThrow(
      BadRequestException,
    );
  });

  it('merges product and variant draft changes, assigns SKUs, validates, and saves', async () => {
    const { useCase, assignSkus, validator, repository, mapper } =
      buildUseCase();

    const updated = await useCase.execute('session-id', 'item-1', {
      selected: false,
      product: { name: 'New Name', base_price: 10 },
      variants: [
        {
          key: 'variant-1',
          row_number: 2,
          name: 'Variant',
          attributes: {},
          is_active: true,
        },
      ],
    });

    expect(assignSkus.execute).toHaveBeenCalledWith([
      expect.objectContaining({
        selected: false,
        product: expect.objectContaining({
          name: 'New Name',
          sku: 'OLD-SKU',
          base_price: 10,
        }),
      }),
    ]);
    expect(validator.validate).toHaveBeenCalled();
    expect(mapper.summarize).toHaveBeenCalled();
    expect(repository.saveSession).toHaveBeenCalledWith(
      expect.objectContaining({
        items: expect.any(Array),
        summary: { selected_products: 1 },
      }),
    );
    expect(updated.items[0].product.name).toBe('New Name');
  });
});
