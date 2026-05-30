import { BadRequestException } from '@nestjs/common';
import { UpdateProductImportMappingUseCase } from '../use-cases/update-product-import-mapping.use-case';

function readySession(overrides: Record<string, unknown> = {}) {
  return {
    id: 'session-id',
    status: 'ready',
    headers: ['name', 'sku', 'price'],
    rows: [{ row_number: 2, values: { name: 'Product', sku: 'SKU' } }],
    items: [],
    summary: {},
    ...overrides,
  };
}

describe('UpdateProductImportMappingUseCase', () => {
  function buildUseCase(session = readySession()) {
    const mappedItems = [{ key: 'item-1' }];
    const itemsWithSkus = [{ key: 'item-1', product: { sku: 'SKU' } }];
    const validatedItems = [{ key: 'item-1', status: 'valid' }];
    const mapper = {
      mapRows: jest.fn().mockReturnValue(mappedItems),
      summarize: jest.fn().mockReturnValue({ total_products: 1 }),
    };
    const assignSkus = {
      execute: jest.fn().mockResolvedValue(itemsWithSkus),
    };
    const validator = {
      validate: jest.fn().mockResolvedValue(validatedItems),
    };
    const repository = {
      getSession: jest.fn().mockResolvedValue(session),
      saveSession: jest.fn().mockResolvedValue(undefined),
    };

    return {
      useCase: new UpdateProductImportMappingUseCase(
        mapper as any,
        assignSkus as any,
        validator as any,
        repository as any,
      ),
      mapper,
      assignSkus,
      validator,
      repository,
      mappedItems,
      itemsWithSkus,
      validatedItems,
    };
  }

  it('rejects sessions that are not ready', async () => {
    const { useCase } = buildUseCase(readySession({ status: 'processing' }));

    await expect(
      useCase.execute('session-id', { mapping: { name: 'name' } }),
    ).rejects.toThrow(BadRequestException);
  });

  it('remaps rows with only valid headers, validates, summarizes, and saves', async () => {
    const {
      useCase,
      mapper,
      assignSkus,
      validator,
      repository,
      mappedItems,
      itemsWithSkus,
      validatedItems,
    } = buildUseCase();

    const result = await useCase.execute('session-id', {
      mapping: {
        name: 'name',
        sku: 'sku',
        base_price: 'missing_header',
      },
    });

    expect(mapper.mapRows).toHaveBeenCalledWith(
      [{ row_number: 2, values: { name: 'Product', sku: 'SKU' } }],
      { name: 'name', sku: 'sku' },
    );
    expect(assignSkus.execute).toHaveBeenCalledWith(mappedItems);
    expect(validator.validate).toHaveBeenCalledWith(itemsWithSkus);
    expect(mapper.summarize).toHaveBeenCalledWith({
      rows: [{ row_number: 2, values: { name: 'Product', sku: 'SKU' } }],
      items: validatedItems,
    });
    expect(repository.saveSession).toHaveBeenCalledWith(
      expect.objectContaining({
        mapping: { name: 'name', sku: 'sku' },
        items: validatedItems,
        summary: { total_products: 1 },
      }),
    );
    expect(result).toMatchObject({
      mapping: { name: 'name', sku: 'sku' },
      items: validatedItems,
    });
  });
});
