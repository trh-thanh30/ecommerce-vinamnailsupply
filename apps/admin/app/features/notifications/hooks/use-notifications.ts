import { ApiError } from '@repo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type InboxNotification,
  type AdminNotificationQueryParams,
  type CreateAdminNotificationPayload,
  type Notification,
  type PaginatedAdminNotificationsResponse,
  type PaginatedInboxNotificationsResponse,
  type UserNotificationQueryParams,
  notificationApi,
  notificationKeys,
} from '../api/notification.api';

export function useAdminNotifications(params?: AdminNotificationQueryParams) {
  return useQuery<PaginatedAdminNotificationsResponse, ApiError>({
    queryKey: notificationKeys.list(params),
    queryFn: () => notificationApi.getAll(params),
  });
}

export function useCreateAdminNotification() {
  const queryClient = useQueryClient();

  return useMutation<Notification, ApiError, CreateAdminNotificationPayload>({
    mutationFn: (payload) => notificationApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    },
  });
}

export function useInboxNotifications(params?: UserNotificationQueryParams) {
  return useQuery<PaginatedInboxNotificationsResponse, ApiError>({
    queryKey: notificationKeys.inboxList(params),
    queryFn: () => notificationApi.getInbox(params),
  });
}

export function useUnreadNotificationCount() {
  return useQuery<number, ApiError>({
    queryKey: notificationKeys.unreadCount(),
    queryFn: () => notificationApi.getUnreadCount(),
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();

  return useMutation<void, ApiError>({
    mutationFn: () => notificationApi.markAllAsRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notificationKeys.inbox });
      queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    },
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();

  return useMutation<void, ApiError, string>({
    mutationFn: (notificationId) => notificationApi.markAsRead(notificationId),
    onSuccess: (_, notificationId) => {
      queryClient.setQueriesData<PaginatedInboxNotificationsResponse | undefined>(
        { queryKey: notificationKeys.inbox },
        (current) => {
          if (!current) return current;

          return {
            ...current,
            data: current.data.map((item) =>
              item.notification_id === notificationId
                ? {
                    ...item,
                    status: 'READ',
                    read_at: item.read_at ?? new Date().toISOString(),
                  }
                : item,
            ),
          };
        },
      );

      queryClient.setQueryData<number | undefined>(notificationKeys.unreadCount(), (current) =>
        typeof current === 'number' ? Math.max(current - 1, 0) : current,
      );
      queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    },
  });
}

export type { InboxNotification };
