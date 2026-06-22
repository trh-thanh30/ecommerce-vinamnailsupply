import { Permission } from '../permission.constants';
import { PermissionRepository } from '../permission.repository';

describe('PermissionRepository', () => {
  it('loads only permission override fields for one user', async () => {
    const overrides = [
      { permission_key: Permission.ORDER_READ, granted: false },
    ];
    const findMany = jest.fn().mockResolvedValue(overrides);
    const repository = new PermissionRepository({
      userPermission: { findMany },
    } as any);

    await expect(repository.findOverridesByUserId('staff-1')).resolves.toEqual(
      overrides,
    );
    expect(findMany).toHaveBeenCalledWith({
      where: { user_id: 'staff-1' },
      select: { permission_key: true, granted: true },
    });
  });

  it('writes overrides and audit rows in the same transaction', async () => {
    const tx = {
      userPermission: {
        findMany: jest
          .fn()
          .mockResolvedValue([
            { permission_key: Permission.ORDER_READ, granted: true },
          ]),
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
        upsert: jest.fn().mockResolvedValue(undefined),
      },
      permissionAuditLog: {
        createMany: jest.fn().mockResolvedValue({ count: 2 }),
      },
    };
    const transaction = jest.fn(
      (callback: (client: typeof tx) => Promise<number>) => callback(tx),
    );
    const repository = new PermissionRepository({
      $transaction: transaction,
    } as any);

    await expect(
      repository.applyOverrideChanges('staff-1', 'admin-1', {
        [Permission.ORDER_READ]: null,
        [Permission.COUPON_READ]: true,
      }),
    ).resolves.toBe(2);

    expect(tx.userPermission.deleteMany).toHaveBeenCalledWith({
      where: {
        user_id: 'staff-1',
        permission_key: Permission.ORDER_READ,
      },
    });
    expect(tx.userPermission.upsert).toHaveBeenCalled();
    expect(tx.permissionAuditLog.createMany).toHaveBeenCalledWith({
      data: expect.arrayContaining([
        expect.objectContaining({
          permission_key: Permission.ORDER_READ,
          previous_value: true,
          new_value: null,
        }),
        expect.objectContaining({
          permission_key: Permission.COUPON_READ,
          previous_value: null,
          new_value: true,
        }),
      ]),
    });
  });

  it('resets every override and audits each removal atomically', async () => {
    const tx = {
      userPermission: {
        findMany: jest.fn().mockResolvedValue([
          { permission_key: Permission.ORDER_READ, granted: false },
          { permission_key: Permission.COUPON_READ, granted: true },
        ]),
        deleteMany: jest.fn().mockResolvedValue({ count: 2 }),
      },
      permissionAuditLog: {
        createMany: jest.fn().mockResolvedValue({ count: 2 }),
      },
    };
    const repository = new PermissionRepository({
      $transaction: (callback: (client: typeof tx) => Promise<number>) =>
        callback(tx),
    } as any);

    await expect(repository.resetOverrides('staff-1', 'admin-1')).resolves.toBe(
      2,
    );
    expect(tx.userPermission.deleteMany).toHaveBeenCalledWith({
      where: { user_id: 'staff-1' },
    });
    expect(tx.permissionAuditLog.createMany).toHaveBeenCalledWith({
      data: expect.arrayContaining([
        expect.objectContaining({
          previous_value: false,
          new_value: null,
        }),
        expect.objectContaining({
          previous_value: true,
          new_value: null,
        }),
      ]),
    });
  });
});
