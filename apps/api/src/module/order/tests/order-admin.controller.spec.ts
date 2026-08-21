import { OrderAdminController } from '../controllers/order-admin.controller';

describe('OrderAdminController', () => {
  it('hard deletes an order through the Admin service', async () => {
    const orderAdminService = {
      hardDeleteByCode: jest.fn().mockResolvedValue(undefined),
    };
    const controller = new OrderAdminController(
      orderAdminService as never,
      {} as never,
      {} as never,
    );

    await expect(controller.hardDelete('ORD000002')).resolves.toBeUndefined();
    expect(orderAdminService.hardDeleteByCode).toHaveBeenCalledWith(
      'ORD000002',
    );
  });
});
