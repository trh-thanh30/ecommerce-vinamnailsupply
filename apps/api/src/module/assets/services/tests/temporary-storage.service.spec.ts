import { Readable } from 'node:stream';
import type { IStorageService } from '../storage.interface';
import { TemporaryStorageService } from '../temporary-storage.service';

describe('TemporaryStorageService', () => {
  const saveMock = jest.fn();
  const deleteMock = jest.fn();
  const getStreamMock = jest.fn();
  const storage: jest.Mocked<IStorageService> = {
    save: saveMock,
    delete: deleteMock,
    getStream: getStreamMock,
  };

  const service = new TemporaryStorageService(storage);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('stores import buffers in temporary object storage', async () => {
    saveMock.mockResolvedValue({
      path: 'temp/imports/session/raw-products.xlsx',
      size: 4,
    });

    await expect(
      service.save(
        Buffer.from('xlsx'),
        'imports/session',
        'raw-products.xlsx',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      ),
    ).resolves.toBe('temp/imports/session/raw-products.xlsx');

    expect(saveMock).toHaveBeenCalledWith(
      {
        buffer: Buffer.from('xlsx'),
        size: 4,
        mimetype:
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      },
      'imports/session',
      'raw-products.xlsx',
      'TEMP',
    );
  });

  it('reads temporary objects into a buffer and deletes them', async () => {
    getStreamMock.mockResolvedValue(
      Readable.from([Buffer.from('xl'), Buffer.from('sx')]),
    );

    await expect(
      service.read('temp/imports/session/raw-products.xlsx'),
    ).resolves.toEqual(Buffer.from('xlsx'));

    await service.delete('temp/imports/session/raw-products.xlsx');

    expect(deleteMock).toHaveBeenCalledWith(
      'temp/imports/session/raw-products.xlsx',
    );
  });
});
