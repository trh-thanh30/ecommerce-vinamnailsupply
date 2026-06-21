import { SetMetadata } from '@nestjs/common';
import type { PermissionKey } from 'app/common/authorization/permission.constants';

export const PERMISSIONS_KEY = 'required_permissions';

/** All listed permissions are required. */
export const RequirePermissions = (...permissions: PermissionKey[]) => {
  if (permissions.length === 0) {
    throw new Error('RequirePermissions needs at least one permission');
  }

  return SetMetadata(PERMISSIONS_KEY, permissions);
};
