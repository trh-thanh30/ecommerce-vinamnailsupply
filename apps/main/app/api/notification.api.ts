import {
  http,
  type Notification,
  type NotificationReadStatus,
  type NotificationRecipient,
} from '@repo/shared';

export type { Notification, NotificationReadStatus };

export interface UserNotificationQueryParams {
  page?: number;
  limit?: number;
  q?: string;
  type?: string;
  status?: NotificationReadStatus;
}

export interface InboxNotification extends NotificationRecipient {
  notification: Notification;
}

export interface PaginatedInboxNotificationsResponse {
  success: boolean;
  data: InboxNotification[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  meta: {
    timestamp: string;
    version: string;
    requestId?: string;
  };
}

interface UnreadCountResponse {
  success: boolean;
  data: {
    unread: number;
  };
  meta: {
    timestamp: string;
    version: string;
    requestId?: string;
  };
}

export const notificationKeys = {
  all: ['shop-notifications'] as const,
  inbox: () => [...notificationKeys.all, 'inbox'] as const,
  inboxList: (params?: UserNotificationQueryParams) =>
    [...notificationKeys.inbox(), 'list', params] as const,
  unreadCount: () => [...notificationKeys.inbox(), 'unread-count'] as const,
};

export const notificationApi = {
  getInbox: async (
    params?: UserNotificationQueryParams,
  ): Promise<PaginatedInboxNotificationsResponse> => {
    const { data } = await http.get<PaginatedInboxNotificationsResponse>('/notifications', {
      params,
    });
    return data;
  },

  getUnreadCount: async (): Promise<number> => {
    const { data } = await http.get<UnreadCountResponse>('/notifications/unread-count');
    return data.data.unread;
  },

  markAllAsRead: async (): Promise<void> => {
    await http.patch('/notifications/read-all');
  },

  markAsRead: async (notificationId: string): Promise<void> => {
    await http.patch(`/notifications/${notificationId}/read`);
  },
};
