import { GuestCustomerCleanupService } from '../services/guest-customer-cleanup.service';

const cleanupConfig = {
  guestCustomerCleanup: {
    enabled: true,
    ttlDays: 7,
    batchSize: 2,
    lockTtlSeconds: 3600,
  },
} as any;

function makePrisma(options?: {
  batches?: string[][];
  deletedCounts?: number[];
  deleteError?: Error;
}) {
  const batches = options?.batches ?? [[]];
  const deletedCounts = options?.deletedCounts ?? [];
  let findCall = 0;
  let deleteCall = 0;

  return {
    customer: {
      findMany: jest.fn().mockImplementation(() => {
        const ids = batches[findCall] ?? [];
        findCall += 1;
        return Promise.resolve(ids.map((id) => ({ id })));
      }),
      deleteMany: jest.fn().mockImplementation(() => {
        if (options?.deleteError) {
          return Promise.reject(options.deleteError);
        }

        const count = deletedCounts[deleteCall] ?? 0;
        deleteCall += 1;
        return Promise.resolve({ count });
      }),
    },
  } as any;
}

function makeRedisService(lockAcquired = true) {
  const client = {
    set: jest.fn().mockResolvedValue(lockAcquired ? 'OK' : null),
    eval: jest.fn().mockResolvedValue(1),
  };

  return {
    client,
    getClient: jest.fn().mockReturnValue(client),
  } as any;
}

function makeTelegramService() {
  return {
    sendGuestCleanupResult: jest.fn().mockResolvedValue(undefined),
  } as any;
}

function makeService(
  prisma: any,
  telegramService: any,
  config = cleanupConfig,
  redisService = makeRedisService(),
) {
  return new GuestCustomerCleanupService(
    prisma,
    telegramService,
    redisService,
    config,
  );
}

describe('GuestCustomerCleanupService', () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date('2026-05-24T03:00:00.000Z'));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('deletes inactive guest customers in batches and rechecks eligibility before delete', async () => {
    const prisma = makePrisma({
      batches: [['guest-1', 'guest-2'], ['guest-3'], []],
      deletedCounts: [2, 1],
    });
    const telegramService = makeTelegramService();
    const redisService = makeRedisService();
    const service = makeService(
      prisma,
      telegramService,
      cleanupConfig,
      redisService,
    );

    await service.cleanupInactiveGuests();

    expect(redisService.client.set).toHaveBeenCalledWith(
      'jobs:guest-customer-cleanup:lock',
      expect.any(String),
      'EX',
      3600,
      'NX',
    );
    expect(redisService.client.eval).toHaveBeenCalledWith(
      expect.any(String),
      1,
      'jobs:guest-customer-cleanup:lock',
      expect.any(String),
    );
    expect(prisma.customer.findMany).toHaveBeenCalledTimes(3);
    expect(prisma.customer.findMany).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        select: { id: true },
        orderBy: { created_at: 'asc' },
        take: 2,
      }),
    );
    expect(prisma.customer.deleteMany).toHaveBeenCalledTimes(2);
    expect(prisma.customer.deleteMany).toHaveBeenNthCalledWith(1, {
      where: {
        AND: [
          { id: { in: ['guest-1', 'guest-2'] } },
          expect.objectContaining({
            is_guest: true,
            user_id: null,
            orders: { none: {} },
            cart: null,
            wishlist: null,
          }),
        ],
      },
    });
    expect(telegramService.sendGuestCleanupResult).toHaveBeenCalledWith({
      status: 'success',
      deletedCount: 3,
      cutoff: new Date('2026-05-17T03:00:00.000Z'),
    });
  });

  it('does not run when cleanup is disabled', async () => {
    const prisma = makePrisma();
    const telegramService = makeTelegramService();
    const service = makeService(prisma, telegramService, {
      guestCustomerCleanup: {
        enabled: false,
        ttlDays: 7,
        batchSize: 2,
        lockTtlSeconds: 3600,
      },
    } as any);

    await service.cleanupInactiveGuests();

    expect(prisma.customer.findMany).not.toHaveBeenCalled();
    expect(prisma.customer.deleteMany).not.toHaveBeenCalled();
    expect(telegramService.sendGuestCleanupResult).not.toHaveBeenCalled();
  });

  it('does not run when another instance holds the advisory lock', async () => {
    const prisma = makePrisma();
    const telegramService = makeTelegramService();
    const redisService = makeRedisService(false);
    const service = makeService(
      prisma,
      telegramService,
      cleanupConfig,
      redisService,
    );

    await service.cleanupInactiveGuests();

    expect(redisService.client.set).toHaveBeenCalledTimes(1);
    expect(redisService.client.eval).not.toHaveBeenCalled();
    expect(prisma.customer.findMany).not.toHaveBeenCalled();
    expect(prisma.customer.deleteMany).not.toHaveBeenCalled();
    expect(telegramService.sendGuestCleanupResult).not.toHaveBeenCalled();
  });

  it('does not throw when there are no inactive guest customers', async () => {
    const prisma = makePrisma({ batches: [[]] });
    const telegramService = makeTelegramService();
    const service = makeService(prisma, telegramService);

    await expect(service.cleanupInactiveGuests()).resolves.toBeUndefined();
    expect(telegramService.sendGuestCleanupResult).toHaveBeenCalledWith({
      status: 'success',
      deletedCount: 0,
      cutoff: new Date('2026-05-17T03:00:00.000Z'),
    });
  });

  it('sends a failure notification, releases the lock, and rethrows when cleanup fails', async () => {
    const error = new Error('database unavailable');
    const prisma = makePrisma({
      batches: [['guest-1']],
      deleteError: error,
    });
    const telegramService = makeTelegramService();
    const service = makeService(prisma, telegramService);

    await expect(service.cleanupInactiveGuests()).rejects.toThrow(
      'database unavailable',
    );
    expect(telegramService.sendGuestCleanupResult).toHaveBeenCalledWith({
      status: 'failure',
      cutoff: new Date('2026-05-17T03:00:00.000Z'),
      error,
    });
  });

  it('does not fail cleanup when Telegram notification fails', async () => {
    const prisma = makePrisma({
      batches: [['guest-1'], []],
      deletedCounts: [1],
    });
    const telegramService = {
      sendGuestCleanupResult: jest
        .fn()
        .mockRejectedValue(new Error('telegram unavailable')),
    } as any;
    const service = makeService(prisma, telegramService);

    await expect(service.cleanupInactiveGuests()).resolves.toBeUndefined();
  });
});
