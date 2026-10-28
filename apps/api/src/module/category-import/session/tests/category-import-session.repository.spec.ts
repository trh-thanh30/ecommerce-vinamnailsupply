import { PrismaService } from 'app/database/prisma/prisma.service';
import { TemporaryStorageService } from 'app/module/assets/services/temporary-storage.service';
import { CategoryImportSessionRepository } from '../category-import-session.repository';

describe('CategoryImportSessionRepository object storage', () => {
  const prisma = {
    importSession: {
      findFirst: jest.fn(),
      deleteMany: jest.fn(),
    },
  };
  const temporaryStorage = {
    save: jest.fn(),
    read: jest.fn(),
    delete: jest.fn(),
  };
  const repository = new CategoryImportSessionRepository(
    prisma as unknown as PrismaService,
    temporaryStorage as unknown as TemporaryStorageService,
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('stores and reads raw category import files through temporary storage', async () => {
    temporaryStorage.save.mockResolvedValue(
      'temp/category-imports/category_import_1/raw-categories.xlsx',
    );
    temporaryStorage.read.mockResolvedValue(Buffer.from('xlsx'));

    const path = await repository.saveRawFile(
      'category_import_1',
      'categories.xlsx',
      Buffer.from('xlsx'),
    );
    await repository.readRawFile('category_import_1', path);

    expect(temporaryStorage.save).toHaveBeenCalledWith(
      Buffer.from('xlsx'),
      'category-imports/category_import_1',
      'raw-categories.xlsx',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    expect(temporaryStorage.read).toHaveBeenCalledWith(path);
  });

  it('deletes the raw MinIO object with the database session', async () => {
    prisma.importSession.findFirst.mockResolvedValue({
      raw_file_name:
        'temp/category-imports/category_import_1/raw-categories.xlsx',
    });
    prisma.importSession.deleteMany.mockResolvedValue({ count: 1 });
    temporaryStorage.delete.mockResolvedValue(undefined);

    await repository.deleteSession('category_import_1');

    expect(temporaryStorage.delete).toHaveBeenCalledWith(
      'temp/category-imports/category_import_1/raw-categories.xlsx',
    );
    expect(temporaryStorage.delete.mock.invocationCallOrder[0]).toBeLessThan(
      prisma.importSession.deleteMany.mock.invocationCallOrder[0],
    );
  });

  it('keeps the database session when deleting the MinIO object fails', async () => {
    prisma.importSession.findFirst.mockResolvedValue({
      raw_file_name:
        'temp/category-imports/category_import_1/raw-categories.xlsx',
    });
    temporaryStorage.delete.mockRejectedValue(new Error('MinIO unavailable'));

    await expect(repository.deleteSession('category_import_1')).rejects.toThrow(
      'MinIO unavailable',
    );

    expect(prisma.importSession.deleteMany).not.toHaveBeenCalled();
  });
});
