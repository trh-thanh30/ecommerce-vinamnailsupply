import { BadRequestException } from '@nestjs/common';
import { UpdateProductImportItemUseCase } from '../use-cases/update-product-import-item.use-case';

function buildUseCase(sessionOverrides: Record<string, unknown> = {}) {
  const mapper = {
    summarize: jest.fn().mockReturnValue({ selected_products: 1 }),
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
            barcode: 'OLD-BARCODE',
            brand_name: 'Old Brand',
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
    validator as any,
    repository as any,
  );

  return { useCase, mapper, validator, repository };
}

describe('UpdateProductImportItemUseCase', () => {
  it('rejects updates before session is ready', async () => {
    const { useCase } = buildUseCase({ status: 'processing' });

    await expect(useCase.execute('session-id', 'item-1', {})).rejects.toThrow(
      BadRequestException,
    );
  });

  it('merges product and variant draft changes, validates, and saves', async () => {
    const { useCase, validator, repository, mapper } = buildUseCase();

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

    expect(validator.validate).toHaveBeenCalledWith([
      expect.objectContaining({
        manually_edited: true,
        selected: false,
        product: expect.objectContaining({
          name: 'New Name',
          sku: 'OLD-SKU',
          base_price: 10,
        }),
      }),
    ]);
    expect(mapper.summarize).toHaveBeenCalled();
    expect(repository.saveSession).toHaveBeenCalledWith(
      expect.objectContaining({
        items: expect.any(Array),
        summary: { selected_products: 1 },
      }),
    );
    expect(updated.items[0].product.name).toBe('New Name');
    expect(updated.items[0].manually_edited).toBe(true);
  });

  it('keeps explicit empty optional fields when a draft field is cleared', async () => {
    const { useCase, validator, repository } = buildUseCase();

    const updated = await useCase.execute('session-id', 'item-1', {
      product: {
        sku: '',
        barcode: '',
        brand_name: '',
      },
    });

    expect(validator.validate).toHaveBeenCalledWith([
      expect.objectContaining({
        product: expect.objectContaining({
          sku: '',
          barcode: '',
          brand_name: '',
        }),
      }),
    ]);
    expect(repository.saveSession).toHaveBeenCalled();
    expect(updated.items[0].product.sku).toBe('');
    expect(updated.items[0].product.barcode).toBe('');
    expect(updated.items[0].product.brand_name).toBe('');
  });

  it('marks an edited item as resolved when validation clears its error', async () => {
    const { useCase } = buildUseCase({
      items: [
        {
          key: 'item-1',
          selected: false,
          status: 'error',
          product: {
            name: 'Product',
            category_path: 'Pedicure Chairs',
            images: [],
            tags: [],
          },
          variants: [],
          errors: [{ level: 'error', code: 'category_path_mismatch' }],
          warnings: [],
        },
      ],
    });

    const updated = await useCase.execute('session-id', 'item-1', {
      product: {
        category_id: 'pedicure-chairs-id',
        category_path: 'Salon Furniture > Pedicure Chairs',
      },
    });

    expect(updated.items[0]).toEqual(
      expect.objectContaining({
        manually_edited: true,
        resolved_error: true,
        status: 'valid',
      }),
    );
  });

  it('clears resolved status when a later edit produces an error', async () => {
    const { useCase, validator } = buildUseCase({
      items: [
        {
          key: 'item-1',
          selected: false,
          manually_edited: true,
          resolved_error: true,
          status: 'warning',
          product: {
            name: 'Product',
            images: [],
            tags: [],
          },
          variants: [],
          errors: [],
          warnings: [],
        },
      ],
    });
    validator.validate.mockImplementationOnce((items) =>
      Promise.resolve(
        items.map((item: any) => ({
          ...item,
          status: 'error',
          errors: [{ level: 'error', code: 'missing_price' }],
          warnings: [],
        })),
      ),
    );

    const updated = await useCase.execute('session-id', 'item-1', {
      product: { base_price: undefined },
    });

    expect(updated.items[0].resolved_error).toBe(false);
    expect(updated.items[0].status).toBe('error');
  });
});
