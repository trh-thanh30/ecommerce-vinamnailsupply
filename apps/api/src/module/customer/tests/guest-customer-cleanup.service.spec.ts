import { GuestCustomerCleanupService } from '../guest-customer-cleanup.service';

function makePrisma(deleteCount = 0) {
  return {
    customer: {
      deleteMany: jest.fn().mockResolvedValue({ count: deleteCount }),
    },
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
    const service = new GuestCustomerCleanupService(prisma);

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
  });

  it('does not throw when there are no inactive guest customers', async () => {
    const prisma = makePrisma(0);
    const service = new GuestCustomerCleanupService(prisma);

    await expect(service.cleanupInactiveGuests()).resolves.toBeUndefined();
  });
});
