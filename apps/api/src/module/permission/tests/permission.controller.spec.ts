import { PERMISSIONS_KEY } from 'app/common/decorators/permissions.decorator';
import { Permission } from '../permission.constants';
import { PermissionController } from '../permission.controller';

describe('PermissionController', () => {
  it('protects every management endpoint with manage-permissions capability', () => {
    expect(Reflect.getMetadata(PERMISSIONS_KEY, PermissionController)).toEqual([
      Permission.STAFF_MANAGE_PERMISSIONS,
    ]);
  });

  it('delegates batch updates with the authenticated actor', async () => {
    const updateOverrides = jest.fn().mockResolvedValue({ changed: 1 });
    const controller = new PermissionController({ updateOverrides } as any);
    const actor = {
      id: 'admin-1',
      role: 'ADMIN',
      status: 'ACTIVE',
    } as any;

    await controller.updateOverrides(actor, 'staff-1', {
      overrides: { [Permission.COUPON_READ]: true },
    });

    expect(updateOverrides).toHaveBeenCalledWith(actor, 'staff-1', {
      [Permission.COUPON_READ]: true,
    });
  });
});
