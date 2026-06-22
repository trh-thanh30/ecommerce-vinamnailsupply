import { user_role, user_status } from '@prisma/client';
import { Permission, STAFF_DEFAULT_PERMISSIONS } from '../permission.constants';
import { PermissionService } from '../permission.service';

const activeSubject = {
  id: 'staff-1',
  role: user_role.STAFF,
  status: user_status.ACTIVE,
};

const activeAdmin = {
  ...activeSubject,
  id: 'admin-1',
  role: user_role.ADMIN,
};

function staffTarget(
  permissions: Array<{ permission_key: string; granted: boolean }> = [],
) {
  return {
    id: 'staff-1',
    role: user_role.STAFF,
    status: user_status.ACTIVE,
    permissions,
  };
}

describe('PermissionService', () => {
  it('gives active admins every permission without querying overrides', async () => {
    const findMany = jest.fn();
    const service = new PermissionService({
      findOverridesByUserId: findMany,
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
      findOverridesByUserId: jest.fn().mockResolvedValue([
        { permission_key: Permission.ORDER_READ, granted: false },
        { permission_key: Permission.COUPON_READ, granted: true },
        { permission_key: 'removed.permission', granted: true },
      ]),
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
      findOverridesByUserId: findMany,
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
      findOverridesByUserId: findMany,
    } as any);
    const request = { user: activeSubject } as any;

    const first = service.getEffectivePermissionsForRequest(request);
    const second = service.getEffectivePermissionsForRequest(request);

    await expect(first).resolves.toBe(await second);
    expect(findMany).toHaveBeenCalledTimes(1);
  });

  it('returns default, override, and effective values for STAFF', async () => {
    const service = new PermissionService({
      findTarget: jest.fn().mockResolvedValue(
        staffTarget([
          { permission_key: Permission.ORDER_READ, granted: false },
          { permission_key: Permission.COUPON_READ, granted: true },
        ]),
      ),
    } as any);

    const matrix = await service.getPermissionMatrix(activeAdmin, 'staff-1');
    const byKey = new Map(matrix.permissions.map((item) => [item.key, item]));

    expect(byKey.get(Permission.ORDER_READ)).toEqual({
      key: Permission.ORDER_READ,
      defaultGranted: true,
      override: false,
      effectiveGranted: false,
    });
    expect(byKey.get(Permission.COUPON_READ)).toEqual({
      key: Permission.COUPON_READ,
      defaultGranted: false,
      override: true,
      effectiveGranted: true,
    });
  });

  it('allows only active ADMIN actors to manage STAFF permissions', async () => {
    const service = new PermissionService({
      findTarget: jest.fn(),
    } as any);

    await expect(
      service.getPermissionMatrix(activeSubject, 'staff-1'),
    ).rejects.toThrow('Only active administrators');
  });

  it('validates keys and applies a batch before returning the new matrix', async () => {
    const findTarget = jest
      .fn()
      .mockResolvedValueOnce(staffTarget())
      .mockResolvedValueOnce(
        staffTarget([
          { permission_key: Permission.COUPON_READ, granted: true },
        ]),
      );
    const applyOverrideChanges = jest.fn().mockResolvedValue(1);
    const service = new PermissionService({
      findTarget,
      applyOverrideChanges,
    } as any);

    const result = await service.updateOverrides(activeAdmin, 'staff-1', {
      [Permission.COUPON_READ]: true,
    });

    expect(applyOverrideChanges).toHaveBeenCalledWith('staff-1', 'admin-1', {
      [Permission.COUPON_READ]: true,
    });
    expect(result.changed).toBe(1);
    expect(
      result.permissions.find((item) => item.key === Permission.COUPON_READ),
    ).toEqual(expect.objectContaining({ effectiveGranted: true }));

    await expect(
      service.updateOverrides(activeAdmin, 'staff-1', {
        'unknown.permission': true,
      }),
    ).rejects.toThrow('Unknown permission key');
  });

  it('rejects non-STAFF targets', async () => {
    const service = new PermissionService({
      findTarget: jest.fn().mockResolvedValue({
        ...staffTarget(),
        role: user_role.ADMIN,
      }),
    } as any);

    await expect(
      service.getPermissionMatrix(activeAdmin, 'admin-2'),
    ).rejects.toThrow('only be managed for STAFF');
  });
});
