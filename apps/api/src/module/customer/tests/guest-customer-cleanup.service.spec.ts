import { GuestCustomerCleanupService } from '../guest-customer-cleanup.service';

function makePrisma(deleteCount = 0) {
  return {
    customer: {
      deleteMany: jest.fn().mockResolvedValue({ count: deleteCount }),
    },
  } as any;
}

function makeTelegramService() {
  return {
    sendGuestCleanupResult: jest.fn().mockResolvedValue(undefined),
  } as any;
}

describe('GuestCustomerCleanupService', () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date('2026-05-24T03:00:00.000Z'));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('deletes only inactive guest customers older than 7 days without related data', async () => {
    const prisma = makePrisma(2);
    const telegramService = makeTelegramService();
    const service = new GuestCustomerCleanupService(prisma, telegramService);

    await service.cleanupInactiveGuests();

    expect(prisma.customer.deleteMany).toHaveBeenCalledWith({
      where: {
        is_guest: true,
        user_id: null,
        OR: [
          { last_seen_at: { lt: new Date('2026-05-17T03:00:00.000Z') } },
          {
            last_seen_at: null,
            created_at: { lt: new Date('2026-05-17T03:00:00.000Z') },
          },
        ],
        orders: { none: {} },
        reviews: { none: {} },
        coupon_usages: { none: {} },
        addresses: { none: {} },
        cart: null,
        wishlist: null,
        loyalty_ledgers: { none: {} },
        wholesale_applications: { none: {} },
      },
    });
    expect(telegramService.sendGuestCleanupResult).toHaveBeenCalledWith({
      status: 'success',
      deletedCount: 2,
      cutoff: new Date('2026-05-17T03:00:00.000Z'),
    });
  });

  it('does not throw when there are no inactive guest customers', async () => {
    const prisma = makePrisma(0);
    const telegramService = makeTelegramService();
    const service = new GuestCustomerCleanupService(prisma, telegramService);

    await expect(service.cleanupInactiveGuests()).resolves.toBeUndefined();
    expect(telegramService.sendGuestCleanupResult).toHaveBeenCalledWith({
      status: 'success',
      deletedCount: 0,
      cutoff: new Date('2026-05-17T03:00:00.000Z'),
    });
  });

  it('sends a failure notification and rethrows when cleanup fails', async () => {
    const error = new Error('database unavailable');
    const prisma = {
      customer: {
        deleteMany: jest.fn().mockRejectedValue(error),
      },
    } as any;
    const telegramService = makeTelegramService();
    const service = new GuestCustomerCleanupService(prisma, telegramService);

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
    const prisma = makePrisma(1);
    const telegramService = {
      sendGuestCleanupResult: jest
        .fn()
        .mockRejectedValue(new Error('telegram unavailable')),
    } as any;
    const service = new GuestCustomerCleanupService(prisma, telegramService);

    await expect(service.cleanupInactiveGuests()).resolves.toBeUndefined();
  });
});
