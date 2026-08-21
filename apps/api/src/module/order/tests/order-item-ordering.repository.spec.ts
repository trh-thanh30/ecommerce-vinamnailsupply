import { OrderAdminRepository } from '../repository/order-admin.repository';
import { OrderRepository } from '../repository/order.repository';

describe('Order item read ordering', () => {
  it('orders items by position for invoice documents', async () => {
    const prisma = {
      order: {
        findUnique: jest.fn().mockResolvedValue(null),
      },
    };
    const repository = new OrderRepository(prisma as never);

    await repository.findInvoiceByCode('ORD000001');

    expect(prisma.order.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        include: expect.objectContaining({
          items: {
            orderBy: { position: 'asc' },
          },
        }),
      }),
    );
  });

  it('orders items by position for Admin order details', async () => {
    const prisma = {
      order: {
        findUnique: jest.fn().mockResolvedValue(null),
      },
    };
    const repository = new OrderAdminRepository(prisma as never);

    await repository.findDetailsByCode('ORD000001');

    expect(prisma.order.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        include: expect.objectContaining({
          items: {
            orderBy: { position: 'asc' },
          },
        }),
      }),
    );
  });
});
