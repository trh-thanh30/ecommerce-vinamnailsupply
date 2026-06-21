import { user_role, user_status } from '@prisma/client';
import { Permission, STAFF_DEFAULT_PERMISSIONS } from './permission.constants';
import { PermissionService } from './permission.service';

const activeSubject = {
  id: 'staff-1',
  role: user_role.STAFF,
  status: user_status.ACTIVE,
};

describe('PermissionService', () => {
  it('gives active admins every permission without querying overrides', async () => {
    const findMany = jest.fn();
    const service = new PermissionService({
      userPermission: { findMany },
    } as any);

    await expect(
      service.hasPermission(
        { ...activeSubject, role: user_role.ADMIN },
        Permission.STAFF_MANAGE_PERMISSIONS,
      ),
    ).resolves.toBe(true);
    expect(findMany).not.toHaveBeenCalled();
  });

  it('applies STAFF grants and revocations on top of defaults', async () => {
    const service = new PermissionService({
      userPermission: {
        findMany: jest.fn().mockResolvedValue([
          { permission_key: Permission.ORDER_READ, granted: false },
          { permission_key: Permission.COUPON_READ, granted: true },
          { permission_key: 'removed.permission', granted: true },
        ]),
      },
    } as any);

    const effective = await service.getEffectivePermissions(activeSubject);

    expect(STAFF_DEFAULT_PERMISSIONS.has(Permission.ORDER_READ)).toBe(true);
    expect(effective.has(Permission.ORDER_READ)).toBe(false);
    expect(effective.has(Permission.COUPON_READ)).toBe(true);
    expect(effective.has('removed.permission' as any)).toBe(false);
  });

  it('denies USER and inactive subjects without querying overrides', async () => {
    const findMany = jest.fn();
    const service = new PermissionService({
      userPermission: { findMany },
    } as any);

    await expect(
      service.getEffectivePermissions({
        ...activeSubject,
        role: user_role.USER,
      }),
    ).resolves.toHaveProperty('size', 0);
    await expect(
      service.getEffectivePermissions({
        ...activeSubject,
        status: user_status.SUSPENDED,
      }),
    ).resolves.toHaveProperty('size', 0);
    expect(findMany).not.toHaveBeenCalled();
  });

  it('loads effective permissions only once per request', async () => {
    const findMany = jest.fn().mockResolvedValue([]);
    const service = new PermissionService({
      userPermission: { findMany },
    } as any);
    const request = { user: activeSubject } as any;

    const first = service.getEffectivePermissionsForRequest(request);
    const second = service.getEffectivePermissionsForRequest(request);

    await expect(first).resolves.toBe(await second);
    expect(findMany).toHaveBeenCalledTimes(1);
  });
});
