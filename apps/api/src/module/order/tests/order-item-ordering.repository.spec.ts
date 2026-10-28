import { OrderAdminRepository } from '../repositories/order-admin.repository';
import { OrderRepository } from '../repositories/order.repository';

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

  it('preserves retained item IDs while replacing and reordering edit lines', async () => {
    const prisma = {
      orderItem: {
        deleteMany: jest.fn(),
        update: jest.fn(),
        create: jest.fn(),
      },
      $executeRaw: jest.fn(),
    };
    const repository = new OrderAdminRepository(prisma as never);
    const requestedItems = [
      { order_item_id: '11111111-1111-4111-8111-111111111111' },
      {},
    ];
    const calculatedItems = [0, 1].map((position) => ({
      productId: `22222222-2222-4222-8222-22222222222${position}`,
      variantId: null,
      name: `Product ${position}`,
      sku: null,
      attributes: {},
      imageUrl: null,
      unitPrice: 10,
      quantity: 1,
      totalPrice: 10,
      lineNote: null,
      taxCategoryId: null,
      taxCategoryCode: null,
      taxCategoryName: null,
      taxRate: 20,
      taxAmount: 1.67,
      taxLabel: 'VAT',
    }));

    await repository.replaceOrderItems(
      '33333333-3333-4333-8333-333333333333',
      requestedItems,
      calculatedItems,
      prisma as never,
    );

    expect(prisma.orderItem.deleteMany).toHaveBeenCalledWith({
      where: {
        order_id: '33333333-3333-4333-8333-333333333333',
        id: { notIn: ['11111111-1111-4111-8111-111111111111'] },
      },
    });
    expect(prisma.$executeRaw).toHaveBeenCalledTimes(1);
    expect(prisma.orderItem.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: '11111111-1111-4111-8111-111111111111' },
        data: expect.objectContaining({ position: 0 }),
      }),
    );
    expect(prisma.orderItem.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          order_id: '33333333-3333-4333-8333-333333333333',
          position: 1,
        }),
      }),
    );
  });

  it('locks payment rows before loading editable order details', async () => {
    const prisma = {
      $queryRaw: jest
        .fn()
        .mockResolvedValueOnce([{ id: 'order-id' }])
        .mockResolvedValueOnce([{ id: 'payment-id' }]),
      order: {
        findUnique: jest
          .fn()
          .mockResolvedValueOnce({ id: 'order-id' })
          .mockResolvedValueOnce({ id: 'order-id', payments: [] }),
      },
    };
    const repository = new OrderAdminRepository(prisma as never);

    await repository.findDetailsByCodeForUpdate('ORD000001', prisma as never);

    expect(prisma.$queryRaw).toHaveBeenCalledTimes(2);
    expect(prisma.order.findUnique).toHaveBeenCalledTimes(2);
  });
});
