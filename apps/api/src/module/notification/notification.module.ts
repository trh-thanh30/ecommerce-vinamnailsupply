import { Module } from '@nestjs/common';
import { PrismaModule } from 'app/database/prisma/prisma.module';
import { NotificationController } from './notification.controller';
import { NotificationRepository } from './repositories/notification.repository';
import { NotificationSchedulerService } from './services/notification-scheduler.service';
import { NotificationService } from './services/notification.service';
import { CreateAdminNotificationUseCase } from './use-cases/create-admin-notification.use-case';
import { CreateSystemNotificationUseCase } from './use-cases/create-system-notification.use-case';
import { GetUserNotificationUseCase } from './use-cases/get-user-notification.use-case';
import { ListUserNotificationsUseCase } from './use-cases/list-user-notifications.use-case';
import { MarkAllNotificationsReadUseCase } from './use-cases/mark-all-notifications-read.use-case';
import { MarkNotificationReadUseCase } from './use-cases/mark-notification-read.use-case';
import { PublishScheduledNotificationsUseCase } from './use-cases/publish-scheduled-notifications.use-case';

@Module({
  imports: [PrismaModule],
  controllers: [NotificationController],
  providers: [
    NotificationService,
    NotificationSchedulerService,
    NotificationRepository,
    CreateAdminNotificationUseCase,
    CreateSystemNotificationUseCase,
    ListUserNotificationsUseCase,
    GetUserNotificationUseCase,
    MarkNotificationReadUseCase,
    MarkAllNotificationsReadUseCase,
    PublishScheduledNotificationsUseCase,
  ],
  exports: [
    NotificationService,
    CreateSystemNotificationUseCase,
    PublishScheduledNotificationsUseCase,
  ],
})
export class NotificationModule {}
