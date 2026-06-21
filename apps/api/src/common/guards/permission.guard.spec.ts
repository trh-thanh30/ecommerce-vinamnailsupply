import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Permission } from 'app/common/authorization/permission.constants';
import { PermissionService } from 'app/common/authorization/permission.service';
import { PERMISSIONS_KEY } from 'app/common/decorators/permissions.decorator';
import { IS_PUBLIC_KEY } from 'app/common/decorators/public.decorator';
import { PermissionGuard } from './permission.guard';

function context(user?: { id: string }): ExecutionContext {
  const handler = () => undefined;
  class TestController {}

  return {
    getHandler: () => handler,
    getClass: () => TestController,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

describe('PermissionGuard', () => {
  it('allows routes without permission metadata', async () => {
    const reflector = {
      getAllAndOverride: jest
        .fn()
        .mockReturnValueOnce(false)
        .mockReturnValueOnce(undefined),
    } as unknown as Reflector;
    const service = {
      getEffectivePermissionsForRequest: jest.fn(),
    } as unknown as PermissionService;

    await expect(
      new PermissionGuard(reflector, service).canActivate(context()),
    ).resolves.toBe(true);
  });

  it('skips permission checks for public handlers', async () => {
    const reflector = new Reflector();
    const executionContext = context();
    const getEffectivePermissionsForRequest = jest.fn();

    Reflect.defineMetadata(
      PERMISSIONS_KEY,
      [Permission.SETTINGS_READ],
      executionContext.getClass(),
    );
    Reflect.defineMetadata(IS_PUBLIC_KEY, true, executionContext.getHandler());

    await expect(
      new PermissionGuard(reflector, {
        getEffectivePermissionsForRequest,
      } as unknown as PermissionService).canActivate(executionContext),
    ).resolves.toBe(true);
    expect(getEffectivePermissionsForRequest).not.toHaveBeenCalled();
  });

  it('requires every permission declared on the handler', async () => {
    const reflector = new Reflector();
    const executionContext = context({ id: 'staff-1' });

    Reflect.defineMetadata(
      PERMISSIONS_KEY,
      [Permission.ORDER_READ, Permission.ORDER_REFUND_CREATE],
      executionContext.getHandler(),
    );

    const guard = new PermissionGuard(reflector, {
      getEffectivePermissionsForRequest: jest
        .fn()
        .mockResolvedValue(new Set([Permission.ORDER_READ])),
    } as unknown as PermissionService);

    await expect(guard.canActivate(executionContext)).rejects.toThrow(
      'Access denied',
    );
  });

  it('allows a user with every required permission', async () => {
    const reflector = new Reflector();
    const executionContext = context({ id: 'staff-1' });

    Reflect.defineMetadata(
      PERMISSIONS_KEY,
      [Permission.ORDER_READ],
      executionContext.getClass(),
    );

    const guard = new PermissionGuard(reflector, {
      getEffectivePermissionsForRequest: jest
        .fn()
        .mockResolvedValue(new Set([Permission.ORDER_READ])),
    } as unknown as PermissionService);

    await expect(guard.canActivate(executionContext)).resolves.toBe(true);
  });
});
