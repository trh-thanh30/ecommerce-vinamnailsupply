import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { PermissionKey } from 'app/common/authorization/permission.constants';
import { PermissionService } from 'app/common/authorization/permission.service';
import { PERMISSIONS_KEY } from 'app/common/decorators/permissions.decorator';
import { IS_PUBLIC_KEY } from 'app/common/decorators/public.decorator';
import { ForbiddenError } from 'app/common/response';
import type { Request } from 'express';

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly permissionService: PermissionService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    const isPublic = this.reflector.getAllAndOverride<boolean>(
      IS_PUBLIC_KEY,
      targets,
    );

    if (isPublic) {
      return true;
    }

    const requiredPermissions = this.reflector.getAllAndOverride<
      readonly PermissionKey[]
    >(PERMISSIONS_KEY, targets);

    if (!requiredPermissions) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    if (!request.user) {
      throw new ForbiddenError('User not found in request');
    }

    const effective =
      await this.permissionService.getEffectivePermissionsForRequest(request);
    const hasEveryPermission = requiredPermissions.every((permission) =>
      effective.has(permission),
    );

    if (!hasEveryPermission) {
      throw new ForbiddenError('Access denied.');
    }

    return true;
  }
}
