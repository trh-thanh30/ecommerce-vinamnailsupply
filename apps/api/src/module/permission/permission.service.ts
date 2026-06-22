import { Injectable } from '@nestjs/common';
import { user_role, user_status } from '@prisma/client';
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from 'app/common/response';
import type { Request } from 'express';
import {
  PermissionRepository,
  type PermissionOverride,
  type PermissionOverrideChanges,
  type PermissionTarget,
} from './permission.repository';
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

export interface PermissionMatrixItem {
  key: PermissionKey;
  defaultGranted: boolean;
  override: boolean | null;
  effectiveGranted: boolean;
}

export interface PermissionMatrix {
  userId: string;
  role: user_role;
  status: user_status;
  permissions: PermissionMatrixItem[];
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

    const overrides = await this.repository.findOverridesByUserId(subject.id);
    return this.applyStaffOverrides(overrides);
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

  async getPermissionMatrix(
    actor: PermissionSubject,
    targetUserId: string,
  ): Promise<PermissionMatrix> {
    this.assertAdminActor(actor);
    const target = await this.getStaffTarget(targetUserId);
    return this.buildMatrix(target);
  }

  async updateOverrides(
    actor: PermissionSubject,
    targetUserId: string,
    changes: Record<string, unknown>,
  ): Promise<PermissionMatrix & { changed: number }> {
    this.assertAdminActor(actor);
    const validated = this.validateChanges(changes);
    await this.getStaffTarget(targetUserId);
    const changed = await this.repository.applyOverrideChanges(
      targetUserId,
      actor.id,
      validated,
    );
    const matrix = await this.getPermissionMatrix(actor, targetUserId);
    return { ...matrix, changed };
  }

  async resetOverrides(
    actor: PermissionSubject,
    targetUserId: string,
  ): Promise<PermissionMatrix & { changed: number }> {
    this.assertAdminActor(actor);
    await this.getStaffTarget(targetUserId);
    const changed = await this.repository.resetOverrides(
      targetUserId,
      actor.id,
    );
    const matrix = await this.getPermissionMatrix(actor, targetUserId);
    return { ...matrix, changed };
  }

  private applyStaffOverrides(
    overrides: PermissionOverride[],
  ): ReadonlySet<PermissionKey> {
    const effective = new Set(STAFF_DEFAULT_PERMISSIONS);

    for (const override of overrides) {
      if (!this.isPermissionKey(override.permission_key)) continue;
      if (override.granted) effective.add(override.permission_key);
      else effective.delete(override.permission_key);
    }

    return effective;
  }

  private buildMatrix(target: PermissionTarget): PermissionMatrix {
    const overrides = new Map<PermissionKey, boolean>();
    for (const item of target.permissions) {
      if (this.isPermissionKey(item.permission_key)) {
        overrides.set(item.permission_key, item.granted);
      }
    }

    return {
      userId: target.id,
      role: target.role,
      status: target.status,
      permissions: PERMISSION_VALUES.map((key) => {
        const defaultGranted = STAFF_DEFAULT_PERMISSIONS.has(key);
        const override = overrides.get(key) ?? null;
        return {
          key,
          defaultGranted,
          override,
          effectiveGranted: override ?? defaultGranted,
        };
      }),
    };
  }

  private validateChanges(
    changes: Record<string, unknown>,
  ): PermissionOverrideChanges {
    const entries = Object.entries(changes);
    if (entries.length === 0) {
      throw new BadRequestError('At least one permission override is required');
    }

    const validated: PermissionOverrideChanges = {};
    for (const [key, value] of entries) {
      if (!this.isPermissionKey(key)) {
        throw new BadRequestError(`Unknown permission key: ${key}`);
      }
      if (value !== true && value !== false && value !== null) {
        throw new BadRequestError(
          `Permission override for ${key} must be true, false, or null`,
        );
      }
      validated[key] = value;
    }
    return validated;
  }

  private assertAdminActor(actor: PermissionSubject): void {
    if (actor.role !== user_role.ADMIN || actor.status !== user_status.ACTIVE) {
      throw new ForbiddenError(
        'Only active administrators can manage permissions',
      );
    }
  }

  private async getStaffTarget(userId: string): Promise<PermissionTarget> {
    const target = await this.repository.findTarget(userId);
    if (!target) throw new NotFoundError('User not found');
    if (target.role !== user_role.STAFF) {
      throw new BadRequestError(
        'Permissions can only be managed for STAFF users',
      );
    }
    return target;
  }

  private isPermissionKey(value: string): value is PermissionKey {
    return ALL_PERMISSION_NAMES.has(value);
  }
}
