import { PrismaService } from 'app/database/prisma/prisma.service';
import { RedisService } from 'app/database/redis/redis.service';
import { ProductImportCleanupTelegramService } from '../notifications/product-import-cleanup-telegram.service';
import { ProductImportCleanupService } from '../services/product-import-cleanup.service';
import { ProductImportSessionRepository } from '../session/product-import-session.repository';

type PrismaMock = {
  importSession: {
    findMany: jest.Mock;
  };
};

type RedisMock = {
  client: {
    set: jest.Mock;
    eval: jest.Mock;
  };
  getClient: jest.Mock;
};

type RepositoryMock = {
  deleteSession: jest.Mock;
};

type TelegramMock = {
  sendCleanupResult: jest.Mock;
};

const cleanupConfig = {
  productImportSessionCleanup: {
    enabled: true,
    cron: '0 0 * * *',
    ttlDays: 7,
    batchSize: 2,
    lockTtlSeconds: 3600,
  },
};

function makePrisma(batches: Array<Array<{ id: string }>> = [[]]) {
  return {
    importSession: {
      findMany: jest
        .fn()
        .mockImplementation(() => Promise.resolve(batches.shift() ?? [])),
    },
  };
}

function makeRedis(lockResult: 'OK' | null = 'OK') {
  const client = {
    set: jest.fn().mockResolvedValue(lockResult),
    eval: jest.fn().mockResolvedValue(1),
  };

  return {
    client,
    getClient: jest.fn().mockReturnValue(client),
  };
}

function makeRepository() {
  return {
    deleteSession: jest.fn().mockResolvedValue(undefined),
  };
}

function makeTelegramService() {
  return {
    sendCleanupResult: jest.fn().mockResolvedValue(undefined),
  };
}

function makeService(
  params: {
    prisma?: PrismaMock;
    repository?: RepositoryMock;
    redis?: RedisMock;
    telegram?: TelegramMock;
    config?: typeof cleanupConfig;
  } = {},
) {
  return new ProductImportCleanupService(
    (params.prisma ?? makePrisma()) as unknown as PrismaService,
    (params.repository ??
      makeRepository()) as unknown as ProductImportSessionRepository,
    (params.redis ?? makeRedis()) as unknown as RedisService,
    (params.telegram ??
      makeTelegramService()) as unknown as ProductImportCleanupTelegramService,
    params.config ?? cleanupConfig,
  );
}

describe('ProductImportCleanupService', () => {
  it('does not run when cleanup is disabled', async () => {
    const prisma = makePrisma([[{ id: 'session-1' }]]);
    const repository = makeRepository();
    const telegram = makeTelegramService();
    const service = makeService({
      prisma,
      repository,
      telegram,
      config: {
        productImportSessionCleanup: {
          ...cleanupConfig.productImportSessionCleanup,
          enabled: false,
        },
      },
    });

    await service.cleanupSessions();

    expect(prisma.importSession.findMany).not.toHaveBeenCalled();
    expect(repository.deleteSession).not.toHaveBeenCalled();
    expect(telegram.sendCleanupResult).not.toHaveBeenCalled();
  });

  it('does not run when cleanup lock is already held', async () => {
    const prisma = makePrisma([[{ id: 'session-1' }]]);
    const repository = makeRepository();
    const telegram = makeTelegramService();
    const service = makeService({
      prisma,
      repository,
      telegram,
      redis: makeRedis(null),
    });

    await service.cleanupSessions();

    expect(prisma.importSession.findMany).not.toHaveBeenCalled();
    expect(repository.deleteSession).not.toHaveBeenCalled();
    expect(telegram.sendCleanupResult).not.toHaveBeenCalled();
  });

  it('deletes expired sessions in batches and sends a success notification', async () => {
    const prisma = makePrisma([
      [{ id: 'session-1' }, { id: 'session-2' }],
      [{ id: 'session-3' }],
      [],
    ]);
    const repository = makeRepository();
    const telegram = makeTelegramService();
    const redis = makeRedis();
    const service = makeService({ prisma, repository, telegram, redis });

    await service.cleanupSessions();

    expect(prisma.importSession.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ type: 'product' }),
        select: { id: true },
        orderBy: { updated_at: 'asc' },
        take: 2,
      }),
    );
    expect(repository.deleteSession).toHaveBeenCalledTimes(3);
    expect(repository.deleteSession).toHaveBeenCalledWith('session-1');
    expect(repository.deleteSession).toHaveBeenCalledWith('session-2');
    expect(repository.deleteSession).toHaveBeenCalledWith('session-3');
    expect(telegram.sendCleanupResult).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'success',
        deletedCount: 3,
        failedCount: 0,
        cutoff: expect.any(Date),
      }),
    );
    expect(redis.client.eval).toHaveBeenCalled();
  });

  it('keeps cleaning remaining sessions when one delete fails', async () => {
    const prisma = makePrisma([[{ id: 'session-1' }, { id: 'session-2' }], []]);
    const repository = makeRepository();
    repository.deleteSession
      .mockRejectedValueOnce(new Error('storage unavailable'))
      .mockResolvedValueOnce(undefined);
    const telegram = makeTelegramService();
    const service = makeService({ prisma, repository, telegram });

    await service.cleanupSessions();

    expect(repository.deleteSession).toHaveBeenCalledTimes(2);
    expect(telegram.sendCleanupResult).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'success',
        deletedCount: 1,
        failedCount: 1,
      }),
    );
  });

  it('sends a failure notification, releases the lock, and rethrows when cleanup fails', async () => {
    const prisma: PrismaMock = {
      importSession: {
        findMany: jest.fn().mockRejectedValue(new Error('db down')),
      },
    };
    const telegram = makeTelegramService();
    const redis = makeRedis();
    const service = makeService({ prisma, telegram, redis });

    await expect(service.cleanupSessions()).rejects.toThrow('db down');

    expect(telegram.sendCleanupResult).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'failure',
        cutoff: expect.any(Date),
        error: expect.any(Error),
      }),
    );
    expect(redis.client.eval).toHaveBeenCalled();
  });

  it('does not fail cleanup when Telegram notification fails', async () => {
    const prisma = makePrisma([[{ id: 'session-1' }], []]);
    const repository = makeRepository();
    const telegram: TelegramMock = {
      sendCleanupResult: jest
        .fn()
        .mockRejectedValue(new Error('telegram unavailable')),
    };
    const service = makeService({ prisma, repository, telegram });

    await expect(service.cleanupSessions()).resolves.toBeUndefined();
    expect(repository.deleteSession).toHaveBeenCalledWith('session-1');
  });
});
