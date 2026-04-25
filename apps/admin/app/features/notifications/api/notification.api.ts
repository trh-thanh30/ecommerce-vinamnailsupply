import {
  http,
  type NotificationReadStatus,
  type AdminNotificationQueryParams,
  type CreateAdminNotificationPayload,
  type Notification,
  type NotificationRecipient,
  type PaginatedAdminNotificationsResponse,
} from '@repo/shared';

export type {
  AdminNotificationQueryParams,
  CreateAdminNotificationPayload,
  Notification,
  NotificationReadStatus,
  PaginatedAdminNotificationsResponse,
};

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

export interface UnreadCountResponse {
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
  all: ['notifications'] as const,
  lists: () => [...notificationKeys.all, 'list'] as const,
  list: (params?: AdminNotificationQueryParams) => [...notificationKeys.lists(), params] as const,
  inbox: ['notifications', 'inbox'] as const,
  inboxList: (params?: UserNotificationQueryParams) =>
    [...notificationKeys.inbox, 'list', params] as const,
  unreadCount: () => [...notificationKeys.inbox, 'unread-count'] as const,
};

export const notificationApi = {
  getAll: async (
    params?: AdminNotificationQueryParams,
  ): Promise<PaginatedAdminNotificationsResponse> => {
    const { data } = await http.get<PaginatedAdminNotificationsResponse>('/notifications/admin', {
      params,
    });
    return data;
  },

  create: async (payload: CreateAdminNotificationPayload): Promise<Notification> => {
    const { data } = await http.post<{ data: Notification }>('/notifications/admin', payload);
    return data.data;
  },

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
