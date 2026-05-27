import { BadRequestException } from '@nestjs/common';
import { ProcessProductImportSessionUseCase } from '../use-cases/process-product-import-session.use-case';

function queuedSession(overrides: Record<string, unknown> = {}) {
  return {
    id: 'session-id',
    file_name: 'products.xlsx',
    raw_file_name: 'raw-products.xlsx',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    status: 'queued',
    progress: 0,
    headers: [],
    mapping: {},
    rows: [],
    items: [],
    summary: {},
    ...overrides,
  };
}

function validItem() {
  return {
    key: 'item-1',
    row_numbers: [2],
    selected: true,
    status: 'valid',
    product: {
      name: 'Product 1',
      sku: 'SKU-1',
      base_price: 10,
      images: [],
      tags: [],
    },
    variants: [],
    errors: [],
    warnings: [],
  };
}

describe('ProcessProductImportSessionUseCase', () => {
  function buildUseCase() {
    const session = queuedSession();
    const parsed = {
      headers: ['name', 'sku', 'base_price'],
      rows: [
        {
          row_number: 2,
          values: { name: 'Product 1', sku: 'SKU-1', base_price: '10' },
        },
      ],
    };
    const mappedItems = [validItem()];
    const itemsWithSkus = [validItem({ product: { ...validItem().product } })];
    const validatedItems = [validItem()];
    const parser = {
      parse: jest.fn().mockResolvedValue(parsed),
    };
    const mapper = {
      inferMapping: jest.fn().mockReturnValue({
        name: 'name',
        sku: 'sku',
        base_price: 'base_price',
      }),
      mapRows: jest.fn().mockReturnValue(mappedItems),
      summarize: jest.fn().mockReturnValue({
        total_rows: 1,
        total_products: 1,
        selected_products: 1,
        valid_products: 1,
        warning_products: 0,
        error_products: 0,
      }),
    };
    const assignSkus = {
      execute: jest.fn().mockResolvedValue(itemsWithSkus),
    };
    const validator = {
      validate: jest.fn().mockResolvedValue(validatedItems),
    };
    const repository = {
      getSession: jest.fn().mockResolvedValue(session),
      readRawFile: jest.fn().mockResolvedValue(Buffer.from('xlsx')),
      saveSession: jest.fn().mockResolvedValue(undefined),
    };

    return {
      useCase: new ProcessProductImportSessionUseCase(
        parser as any,
        mapper as any,
        assignSkus as any,
        validator as any,
        repository as any,
      ),
      parser,
      mapper,
      assignSkus,
      validator,
      repository,
      parsed,
      mappedItems,
      itemsWithSkus,
      validatedItems,
    };
  }

  it('parses the raw file and saves a ready session with progress checkpoints', async () => {
    const {
      useCase,
      parser,
      mapper,
      assignSkus,
      validator,
      repository,
      parsed,
      mappedItems,
      itemsWithSkus,
      validatedItems,
    } = buildUseCase();

    const result = await useCase.execute('session-id');

    expect(repository.readRawFile).toHaveBeenCalledWith(
      'session-id',
      'raw-products.xlsx',
    );
    expect(parser.parse).toHaveBeenCalledWith(Buffer.from('xlsx'));
    expect(mapper.inferMapping).toHaveBeenCalledWith(parsed.headers);
    expect(mapper.mapRows).toHaveBeenCalledWith(parsed.rows, {
      name: 'name',
      sku: 'sku',
      base_price: 'base_price',
    });
    expect(assignSkus.execute).toHaveBeenCalledWith(mappedItems);
    expect(validator.validate).toHaveBeenCalledWith(itemsWithSkus);
    expect(repository.saveSession).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'processing', progress: 10 }),
    );
    expect(repository.saveSession).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'processing', progress: 95 }),
    );
    expect(repository.saveSession).toHaveBeenLastCalledWith(
      expect.objectContaining({
        status: 'ready',
        progress: 100,
        headers: parsed.headers,
        rows: parsed.rows,
        items: validatedItems,
      }),
    );
    expect(result).toMatchObject({ status: 'ready', progress: 100 });
  });

  it('marks the session failed when the file has no headers', async () => {
    const { useCase, parser, repository } = buildUseCase();
    parser.parse.mockResolvedValueOnce({ headers: [], rows: [] });

    await expect(useCase.execute('session-id')).rejects.toThrow(
      BadRequestException,
    );
    expect(repository.saveSession).toHaveBeenLastCalledWith(
      expect.objectContaining({
        status: 'failed',
        progress: 100,
        error: 'The uploaded file does not contain headers',
      }),
    );
  });

  it('marks the session failed when processing throws', async () => {
    const { useCase, validator, repository } = buildUseCase();
    validator.validate.mockRejectedValueOnce(new Error('validation failed'));

    await expect(useCase.execute('session-id')).rejects.toThrow(
      'validation failed',
    );
    expect(repository.saveSession).toHaveBeenLastCalledWith(
      expect.objectContaining({
        status: 'failed',
        progress: 100,
        error: 'validation failed',
      }),
    );
  });
});
