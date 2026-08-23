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

  it('opens and previews the Admin Order edit contract', async () => {
    const editDetail = { order: { order_code: 'ORD000002' }, capability: {} };
    const preview = { can_edit: true, changed_fields: ['items'] };
    const orderAdminService = {
      getEditDetail: jest.fn().mockResolvedValue(editDetail),
      previewEdit: jest.fn().mockResolvedValue(preview),
    };
    const controller = new OrderAdminController(
      orderAdminService as never,
      {} as never,
      {} as never,
    );
    const payload = {
      expected_updated_at: '2026-08-22T10:00:00.000Z',
      edit_reason: 'Customer requested a change',
    };

    await expect(controller.getEditDetail('ORD000002')).resolves.toBe(
      editDetail,
    );
    await expect(controller.previewEdit('ORD000002', payload)).resolves.toBe(
      preview,
    );
    expect(orderAdminService.previewEdit).toHaveBeenCalledWith(
      'ORD000002',
      payload,
    );
  });

  it('passes the authenticated actor when customer information is updated', async () => {
    const orderAdminService = {
      updateCustomerInfoByCode: jest
        .fn()
        .mockResolvedValue({ order_code: 'ORD000002' }),
    };
    const controller = new OrderAdminController(
      orderAdminService as never,
      {} as never,
      {} as never,
    );
    const actor = { id: 'admin-id' } as never;
    const payload = { receiver_name: 'Jane' };

    await controller.updateCustomerInfo('ORD000002', payload, actor);

    expect(orderAdminService.updateCustomerInfoByCode).toHaveBeenCalledWith(
      'ORD000002',
      payload,
      actor,
    );
  });

  it('passes the authenticated actor to the transaction-safe order update', async () => {
    const updated = { order_code: 'ORD000002' };
    const orderAdminService = {
      update: jest.fn().mockResolvedValue(updated),
    };
    const controller = new OrderAdminController(
      orderAdminService as never,
      {} as never,
      {} as never,
    );
    const actor = { id: 'admin-id' } as never;
    const payload = {
      expected_updated_at: '2026-08-22T10:00:00.000Z',
      edit_reason: 'Customer requested a change',
      note: 'Updated note',
    };

    await expect(controller.update('ORD000002', payload, actor)).resolves.toBe(
      updated,
    );
    expect(orderAdminService.update).toHaveBeenCalledWith(
      'ORD000002',
      payload,
      actor,
    );
  });
});
