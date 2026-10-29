import { Injectable } from '@nestjs/common';
import { ListNotificationsDto } from '../dto/list-notifications.dto';
import { NotificationRepository } from '../repositories/notification.repository';

@Injectable()
export class ListUserNotificationsUseCase {
  constructor(
    private readonly notificationRepository: NotificationRepository,
  ) {}

  execute(userId: string, query: ListNotificationsDto) {
    return this.notificationRepository.listForUser(userId, query);
  }
}
