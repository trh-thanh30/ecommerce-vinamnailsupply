import type { Prisma } from '@prisma/client';
import { CustomerRepository } from '../repositories/customer.repository';

describe('CustomerRepository customer list visibility', () => {
  it('excludes placeholder-name IDs from every count and page query without filtering guest accounts', async () => {
    const prisma = {
      $queryRaw: jest
        .fn()
        .mockResolvedValue([
          { id: 'placeholder-customer' },
          { id: 'spaced-guest' },
          { id: 'full-name-guest' },
          { id: 'empty-full-name' },
        ]),
      customer: {
        count: jest
          .fn<Promise<number>, [Prisma.CustomerCountArgs]>()
          .mockResolvedValueOnce(0)
          .mockResolvedValueOnce(0)
          .mockResolvedValueOnce(1)
          .mockResolvedValueOnce(0),
        findMany: jest
          .fn<
            Promise<
              {
                id: string;
                username: string;
                is_guest?: boolean;
                user?: { full_name: string | null } | null;
              }[]
            >,
            [Prisma.CustomerFindManyArgs]
          >()
          .mockResolvedValue([
            { id: 'named-guest', username: 'Alice', is_guest: true },
          ]),
      },
    };
    // Only the Prisma methods exercised by this repository query are mocked.

    const repository = new CustomerRepository(prisma as never);
    const result = await repository.findMany({
      where: { customer_tier: 'MEMBER' },
      skip: 0,
      take: 10,
      orderBy: { created_at: 'desc' },
    });

    expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);
    const visibility = {
      AND: [
        { customer_tier: 'MEMBER' },
        {
          id: {
            notIn: [
              'placeholder-customer',
              'spaced-guest',
              'full-name-guest',
              'empty-full-name',
            ],
          },
        },
      ],
    };
    for (const [args] of prisma.customer.count.mock.calls) {
      expect(args.where?.AND).toContainEqual(visibility);
      expect(JSON.stringify(args.where)).not.toContain('is_guest');
    }
    const pageQuery = prisma.customer.findMany.mock.calls[0]?.[0];
    expect(pageQuery?.where?.AND).toContainEqual(visibility);
    expect(pageQuery?.skip).toBe(0);
    expect(pageQuery?.take).toBe(1);
    expect(result.data).toEqual([
      { id: 'named-guest', username: 'Alice', is_guest: true },
    ]);
    expect(result.pagination.total).toBe(1);
  });
});

describe('CustomerRepository order item ordering', () => {
  it('orders items by position in the customer detail response', async () => {
    const prisma = {
      customer: {
        findUnique: jest.fn().mockResolvedValue(null),
      },
    };
    const repository = new CustomerRepository(prisma as never);

    await repository.findDetail('customer-id');

    expect(prisma.customer.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        include: expect.objectContaining({
          orders: expect.objectContaining({
            include: {
              items: {
                orderBy: { position: 'asc' },
              },
            },
          }),
        }),
      }),
    );
  });

  it("orders items by position when listing a customer's orders", async () => {
    const prisma = {
      order: {
        findMany: jest.fn().mockResolvedValue([]),
        count: jest.fn().mockResolvedValue(0),
      },
    };
    const repository = new CustomerRepository(prisma as never);

    await repository.findOrders('customer-id', {
      where: {},
      skip: 0,
      take: 10,
      orderBy: { created_at: 'desc' },
    });

    expect(prisma.order.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        include: {
          items: {
            orderBy: { position: 'asc' },
          },
        },
      }),
    );
  });
});
