import { Injectable } from '@nestjs/common';
import { user_role, user_status } from '@prisma/client';
import type { Request } from 'express';
import { PermissionRepository } from './permission.repository';
import {
  Permission,
  type PermissionKey,
  STAFF_DEFAULT_PERMISSIONS,
} from './permission.constants';

export interface PermissionSubject {
  id: string;
  role: user_role;
  status: user_status;
}

const PERMISSION_SET_PROMISE = Symbol('permissionSetPromise');

type PermissionRequest = Request & {
  [PERMISSION_SET_PROMISE]?: Promise<ReadonlySet<PermissionKey>>;
};

const PERMISSION_VALUES = Object.values(Permission);
const ALL_PERMISSIONS: ReadonlySet<PermissionKey> = new Set(PERMISSION_VALUES);
const ALL_PERMISSION_NAMES: ReadonlySet<string> = new Set(PERMISSION_VALUES);
const NO_PERMISSIONS: ReadonlySet<PermissionKey> = new Set();

@Injectable()
export class PermissionService {
  constructor(private readonly repository: PermissionRepository) {}

  async hasPermission(
    subject: PermissionSubject,
    permission: PermissionKey,
  ): Promise<boolean> {
    const permissions = await this.getEffectivePermissions(subject);
    return permissions.has(permission);
  }

  async getEffectivePermissions(
    subject: PermissionSubject,
  ): Promise<ReadonlySet<PermissionKey>> {
    if (subject.status !== user_status.ACTIVE) {
      return NO_PERMISSIONS;
    }

    if (subject.role === user_role.ADMIN) {
      return ALL_PERMISSIONS;
    }

    if (subject.role !== user_role.STAFF) {
      return NO_PERMISSIONS;
    }

    const effective = new Set(STAFF_DEFAULT_PERMISSIONS);
    const overrides = await this.repository.findOverridesByUserId(subject.id);

    for (const override of overrides) {
      if (!this.isPermissionKey(override.permission_key)) {
        continue;
      }

      if (override.granted) {
        effective.add(override.permission_key);
      } else {
        effective.delete(override.permission_key);
      }
    }

    return effective;
  }

  getEffectivePermissionsForRequest(
    request: PermissionRequest,
  ): Promise<ReadonlySet<PermissionKey>> {
    if (!request.user) {
      return Promise.resolve(NO_PERMISSIONS);
    }

    request[PERMISSION_SET_PROMISE] ??= this.getEffectivePermissions(
      request.user,
    );
    return request[PERMISSION_SET_PROMISE];
  }

  private isPermissionKey(value: string): value is PermissionKey {
    return ALL_PERMISSION_NAMES.has(value);
  }
}
