import { OrderAdminRepository } from '../repositories/order-admin.repository';

describe('Admin order payment link lookup', () => {
  it('finds an order by code regardless of whether it came from admin or storefront', async () => {
    const prisma = {
      order: {
        findFirst: jest.fn().mockResolvedValue(null),
      },
    };
    const repository = new OrderAdminRepository(prisma as never);

    await repository.findForPaymentLink('ORD000001');

    expect(prisma.order.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { order_code: 'ORD000001' },
      }),
    );
  });
});
