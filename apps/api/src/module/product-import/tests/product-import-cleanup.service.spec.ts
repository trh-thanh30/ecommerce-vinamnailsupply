import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { ProductImportSessionRepository } from '../repository/product-import-session.repository';
import { ProductImportCleanupService } from '../product-import-cleanup.service';

describe('ProductImportCleanupService', () => {
  let service: ProductImportCleanupService;
  let prisma: PrismaService;
  let repository: ProductImportSessionRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductImportCleanupService,
        {
          provide: PrismaService,
          useValue: {
            productImportSession: {
              findMany: jest.fn(),
            },
          },
        },
        {
          provide: ProductImportSessionRepository,
          useValue: {
            deleteSession: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<ProductImportCleanupService>(
      ProductImportCleanupService,
    );
    prisma = module.get<PrismaService>(PrismaService);
    repository = module.get<ProductImportSessionRepository>(
      ProductImportSessionRepository,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('does nothing if no sessions are expired', async () => {
    const findManySpy = jest
      .spyOn(prisma.productImportSession, 'findMany')
      .mockResolvedValue([]);
    const deleteSpy = jest.spyOn(repository, 'deleteSession');

    await service.cleanupSessions();

    expect(findManySpy).toHaveBeenCalled();
    expect(deleteSpy).not.toHaveBeenCalled();
  });

  it('deletes expired sessions', async () => {
    const expired = [{ id: 'sess-1' }, { id: 'sess-2' }];
    const findManySpy = jest
      .spyOn(prisma.productImportSession, 'findMany')
      .mockResolvedValue(expired as any);
    const deleteSpy = jest
      .spyOn(repository, 'deleteSession')
      .mockResolvedValue(undefined as any);

    await service.cleanupSessions();

    expect(findManySpy).toHaveBeenCalled();
    expect(deleteSpy).toHaveBeenCalledTimes(2);
    expect(deleteSpy).toHaveBeenCalledWith('sess-1');
    expect(deleteSpy).toHaveBeenCalledWith('sess-2');
  });
});
