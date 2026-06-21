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
});
