import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { user_role } from '@prisma/client';
import { Permission } from 'app/common/authorization/permission.constants';
import { RequirePermissions } from 'app/common/decorators/permissions.decorator';
import { User } from 'app/common/decorators/user.decorator';
import { PaginatedResponse } from 'app/common/response';
import { CreateAdminNotificationDto } from './dto/create-admin-notification.dto';
import { ListAdminNotificationsDto } from './dto/list-admin-notifications.dto';
import { ListNotificationsDto } from './dto/list-notifications.dto';
import { NotificationService } from './service/notification.service';

type AuthUser = {
  id: string;
  role: user_role;
};

@Controller('notifications')
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Post('admin')
  @RequirePermissions(Permission.NOTIFICATION_CREATE)
  createAdminNotification(
    @Body() dto: CreateAdminNotificationDto,
    @User() user: AuthUser,
  ) {
    return this.notificationService.createAdmin(dto, user.id);
  }

  @Get('admin')
  @RequirePermissions(Permission.NOTIFICATION_READ)
  async listAdmin(@Query() query: ListAdminNotificationsDto) {
    const { data, total } = await this.notificationService.listAdmin(query);

    return PaginatedResponse.from(
      data,
      query.page,
      query.limit,
      total,
      'Notifications fetched successfully',
    );
  }

  @Post('admin/scheduled/publish')
  @RequirePermissions(Permission.NOTIFICATION_PUBLISH)
  publishScheduledNotifications() {
    return this.notificationService.publishScheduled();
  }

  @Get('unread-count')
  async countUnread(@User() user: AuthUser) {
    const unread = await this.notificationService.countUnread(user.id);
    return { unread };
  }

  @Get()
  async listUser(@Query() query: ListNotificationsDto, @User() user: AuthUser) {
    const { data, total } = await this.notificationService.listUser(
      user.id,
      query,
    );

    return PaginatedResponse.from(
      data,
      query.page,
      query.limit,
      total,
      'Notifications fetched successfully',
    );
  }

  @Get(':id')
  getDetail(@Param('id') id: string, @User() user: AuthUser) {
    return this.notificationService.getUserNotification(id, user.id);
  }

  @Patch('read-all')
  markAllAsRead(@User() user: AuthUser) {
    return this.notificationService.markAllAsRead(user.id);
  }

  @Patch(':id/read')
  markAsRead(@Param('id') id: string, @User() user: AuthUser) {
    return this.notificationService.markAsRead(id, user.id);
  }
}
