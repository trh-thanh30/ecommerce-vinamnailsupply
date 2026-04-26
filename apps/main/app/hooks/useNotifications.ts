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
      const readAt = new Date().toISOString();

      // Update cache: mark all UNREAD → READ
      queryClient.setQueriesData<PaginatedInboxNotificationsResponse | undefined>(
        { queryKey: notificationKeys.inbox() },
        (current) => {
          if (!current) return current;
          return {
            ...current,
            data: current.data.map((item) =>
              item.status === 'UNREAD'
                ? { ...item, status: 'READ' as const, read_at: item.read_at ?? readAt }
                : item,
            ),
          };
        },
      );

      // Reset unread badge to 0
      queryClient.setQueryData(notificationKeys.unreadCount(), 0);
    },
    onSettled: () => {
      // Sync with server after mutation completes (success or error)
      queryClient.invalidateQueries({ queryKey: notificationKeys.inbox() });
    },
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();

  return useMutation<void, ApiError, string>({
    mutationFn: (notificationId) => notificationApi.markAsRead(notificationId),
    onSuccess: (_, notificationId) => {
      const readAt = new Date().toISOString();

      // Update the specific notification in all inbox caches
      queryClient.setQueriesData<PaginatedInboxNotificationsResponse | undefined>(
        { queryKey: notificationKeys.inbox() },
        (current) => {
          if (!current) return current;
          return {
            ...current,
            data: current.data.map((item) => {
              if (item.notification_id !== notificationId) return item;
              return {
                ...item,
                status: 'READ' as const,
                read_at: item.read_at ?? readAt,
              };
            }),
          };
        },
      );

      // Decrease unread badge count by 1
      queryClient.setQueryData<number | undefined>(notificationKeys.unreadCount(), (current) =>
        typeof current === 'number' ? Math.max(current - 1, 0) : current,
      );
    },
    onSettled: () => {
      // Sync with server after mutation completes (success or error)
      queryClient.invalidateQueries({ queryKey: notificationKeys.inbox() });
    },
  });
}

export type { InboxNotification };
