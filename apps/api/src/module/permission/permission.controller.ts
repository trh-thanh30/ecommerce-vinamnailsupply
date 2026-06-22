import { Body, Controller, Delete, Get, Param, Put } from '@nestjs/common';
import { RequirePermissions } from 'app/common/decorators/permissions.decorator';
import { User } from 'app/common/decorators/user.decorator';
import { Permission } from './permission.constants';
import { UpdatePermissionOverridesDto } from './dto/update-permission-overrides.dto';
import {
  PermissionService,
  type PermissionSubject,
} from './permission.service';

@Controller('users/:userId')
@RequirePermissions(Permission.STAFF_MANAGE_PERMISSIONS)
export class PermissionController {
  constructor(private readonly permissionService: PermissionService) {}

  @Get('permissions')
  getPermissions(
    @User() actor: PermissionSubject,
    @Param('userId') userId: string,
  ) {
    return this.permissionService.getPermissionMatrix(actor, userId);
  }

  @Put('permission-overrides')
  updateOverrides(
    @User() actor: PermissionSubject,
    @Param('userId') userId: string,
    @Body() dto: UpdatePermissionOverridesDto,
  ) {
    return this.permissionService.updateOverrides(actor, userId, dto.overrides);
  }

  @Delete('permission-overrides')
  resetOverrides(
    @User() actor: PermissionSubject,
    @Param('userId') userId: string,
  ) {
    return this.permissionService.resetOverrides(actor, userId);
  }
}
