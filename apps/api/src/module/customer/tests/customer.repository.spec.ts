import { CustomerRepository } from '../repositories/customer.repository';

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
