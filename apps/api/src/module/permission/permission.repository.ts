import { Injectable } from '@nestjs/common';
import { type Prisma, user_role, user_status } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { Permission, type PermissionKey } from './permission.constants';

export interface PermissionOverride {
  permission_key: string;
  granted: boolean;
}

export interface PermissionTarget {
  id: string;
  role: user_role;
  status: user_status;
  permissions: PermissionOverride[];
}

export type PermissionOverrideChanges = Partial<
  Record<PermissionKey, boolean | null>
>;

@Injectable()
export class PermissionRepository {
  constructor(private readonly prisma: PrismaService) {}

  findOverridesByUserId(userId: string): Promise<PermissionOverride[]> {
    return this.prisma.userPermission.findMany({
      where: { user_id: userId },
      select: { permission_key: true, granted: true },
    });
  }

  findTarget(userId: string): Promise<PermissionTarget | null> {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        role: true,
        status: true,
        permissions: {
          select: { permission_key: true, granted: true },
        },
      },
    });
  }

  applyOverrideChanges(
    targetUserId: string,
    actorUserId: string,
    changes: PermissionOverrideChanges,
  ): Promise<number> {
    return this.prisma.$transaction(async (tx) => {
      const entries: Array<[PermissionKey, boolean | null]> = [];
      for (const permissionKey of Object.values(Permission)) {
        const value = changes[permissionKey];
        if (value !== undefined) entries.push([permissionKey, value]);
      }
      const existing = await tx.userPermission.findMany({
        where: {
          user_id: targetUserId,
          permission_key: { in: entries.map(([key]) => key) },
        },
        select: { permission_key: true, granted: true },
      });
      const previousByKey = new Map(
        existing.map((override) => [override.permission_key, override.granted]),
      );
      const auditRows: Prisma.PermissionAuditLogCreateManyInput[] = [];

      for (const [permissionKey, nextValue] of entries) {
        const previousValue = previousByKey.get(permissionKey) ?? null;
        if (previousValue === nextValue) continue;

        if (nextValue === null) {
          await tx.userPermission.deleteMany({
            where: {
              user_id: targetUserId,
              permission_key: permissionKey,
            },
          });
        } else {
          await tx.userPermission.upsert({
            where: {
              user_id_permission_key: {
                user_id: targetUserId,
                permission_key: permissionKey,
              },
            },
            create: {
              user_id: targetUserId,
              permission_key: permissionKey,
              granted: nextValue,
            },
            update: { granted: nextValue },
          });
        }

        auditRows.push({
          target_user_id: targetUserId,
          actor_user_id: actorUserId,
          permission_key: permissionKey,
          previous_value: previousValue,
          new_value: nextValue,
        });
      }

      if (auditRows.length > 0) {
        await tx.permissionAuditLog.createMany({ data: auditRows });
      }

      return auditRows.length;
    });
  }

  resetOverrides(targetUserId: string, actorUserId: string): Promise<number> {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.userPermission.findMany({
        where: { user_id: targetUserId },
        select: { permission_key: true, granted: true },
      });

      if (existing.length === 0) return 0;

      await tx.userPermission.deleteMany({
        where: { user_id: targetUserId },
      });
      await tx.permissionAuditLog.createMany({
        data: existing.map((override) => ({
          target_user_id: targetUserId,
          actor_user_id: actorUserId,
          permission_key: override.permission_key,
          previous_value: override.granted,
          new_value: null,
        })),
      });

      return existing.length;
    });
  }
}
