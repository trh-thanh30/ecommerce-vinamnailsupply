import { useAuthStore } from '@/app/(shop)/store/useAuthStore';
import { ApiError } from '@repo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type InboxNotification,
  type PaginatedInboxNotificationsResponse,
  type UserNotificationQueryParams,
  notificationApi,
  notificationKeys,
} from '../api/notification.api';

export function useInboxNotifications(params?: UserNotificationQueryParams) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return useQuery<PaginatedInboxNotificationsResponse, ApiError>({
    queryKey: notificationKeys.inboxList(params),
    queryFn: () => notificationApi.getInbox(params),
    enabled: isAuthenticated,
  });
}

export function useUnreadNotificationCount() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return useQuery<number, ApiError>({
    queryKey: notificationKeys.unreadCount(),
    queryFn: () => notificationApi.getUnreadCount(),
    enabled: isAuthenticated,
    refetchInterval: 60_000,
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();

  return useMutation<void, ApiError>({
    mutationFn: () => notificationApi.markAllAsRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notificationKeys.inbox() });
      queryClient.setQueryData(notificationKeys.unreadCount(), 0);
    },
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();

  return useMutation<void, ApiError, string>({
    mutationFn: (notificationId) => notificationApi.markAsRead(notificationId),
    onMutate: async (notificationId) => {
      await queryClient.cancelQueries({ queryKey: notificationKeys.inbox() });

      const readAt = new Date().toISOString();
      let shouldDecreaseUnreadCount = false;

      queryClient.setQueriesData<PaginatedInboxNotificationsResponse | undefined>(
        { queryKey: notificationKeys.inbox() },
        (current) => {
          if (!current) return current;

          return {
            ...current,
            data: current.data.map((item) => {
              if (item.notification_id !== notificationId) {
                return item;
              }

              if (item.status === 'UNREAD') {
                shouldDecreaseUnreadCount = true;
              }

              return {
                ...item,
                status: 'READ',
                read_at: item.read_at ?? readAt,
              };
            }),
          };
        },
      );

      if (shouldDecreaseUnreadCount) {
        queryClient.setQueryData<number | undefined>(notificationKeys.unreadCount(), (current) =>
          typeof current === 'number' ? Math.max(current - 1, 0) : current,
        );
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: notificationKeys.inbox() });
    },
  });
}

export type { InboxNotification };
