import { BadRequestException } from '@nestjs/common';
import { productImportConfig } from '../product-import.config';
import { CreateProductImportSessionUseCase } from '../use-cases/create-product-import-session.use-case';

describe('CreateProductImportSessionUseCase', () => {
  function buildUseCase() {
    const config = productImportConfig();
    const mapper = {
      summarize: jest.fn().mockReturnValue({
        total_rows: 0,
        total_products: 0,
        selected_products: 0,
        valid_products: 0,
        warning_products: 0,
        error_products: 0,
      }),
    };
    const repository = {
      createSessionId: jest.fn().mockReturnValue('import_session_1'),
      saveRawFile: jest.fn().mockResolvedValue('raw-products.xlsx'),
      saveSession: jest.fn().mockResolvedValue(undefined),
    };
    const queue = {
      add: jest.fn().mockResolvedValue(undefined),
    };

    return {
      useCase: new CreateProductImportSessionUseCase(
        mapper as any,
        repository as any,
        config,
        queue as any,
      ),
      mapper,
      repository,
      config,
      queue,
    };
  }

  it('rejects missing upload file', async () => {
    const { useCase } = buildUseCase();

    await expect(useCase.execute(undefined as any)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('stores the raw file, creates a queued session, and enqueues parsing', async () => {
    const { useCase, mapper, repository, queue } = buildUseCase();
    const file = {
      originalname: 'products.xlsx',
      buffer: Buffer.from('xlsx'),
      size: 4,
    } as Express.Multer.File;

    const session = await useCase.execute(file);

    expect(repository.createSessionId).toHaveBeenCalled();
    expect(repository.saveRawFile).toHaveBeenCalledWith(
      'import_session_1',
      'products.xlsx',
      file.buffer,
    );
    expect(mapper.summarize).toHaveBeenCalledWith({ rows: [], items: [] });
    expect(repository.saveSession).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'import_session_1',
        file_name: 'products.xlsx',
        raw_file_name: 'raw-products.xlsx',
        status: 'queued',
        progress: 0,
        headers: [],
        mapping: {},
        rows: [],
        items: [],
      }),
    );
    expect(queue.add).toHaveBeenCalledWith(
      'parse',
      {
        type: 'parse',
        sessionId: 'import_session_1',
      },
      { jobId: 'product-import:parse:import_session_1' },
    );
    expect(session).toMatchObject({
      id: 'import_session_1',
      status: 'queued',
    });
  });

  it('rejects Excel files larger than the import limit', async () => {
    const { useCase, config } = buildUseCase();
    const file = {
      originalname: 'products.xlsx',
      buffer: Buffer.from('xlsx'),
      size: config.maxFileSizeBytes + 1,
    } as Express.Multer.File;

    await expect(useCase.execute(file)).rejects.toThrow(BadRequestException);
  });
});
