export type NotificationSource = 'ADMIN' | 'SYSTEM';

export type NotificationScope = 'ALL' | 'ROLE' | 'USER';

export type NotificationDeliveryStatus = 'SCHEDULED' | 'SENT';

export type NotificationReadStatus = 'UNREAD' | 'READ';

export type NotificationUserRole = 'ADMIN' | 'STAFF' | 'USER';

export interface NotificationTargetMetadata {
  scope: NotificationScope;
  target_roles: NotificationUserRole[];
  target_user_ids: string[];
}

export interface NotificationMetadata extends Record<string, unknown> {
  target?: NotificationTargetMetadata;
}

export interface NotificationRecipient {
  id: string;
  notification_id: string;
  user_id: string;
  status: NotificationReadStatus;
  read_at?: string | Date | null;
  delivered_at: string | Date;
  created_at: string | Date;
}

export interface NotificationCreator {
  id: string;
  email: string;
  username: string;
  full_name?: string | null;
  role: NotificationUserRole;
}

export interface Notification {
  id: string;
  title: string;
  content: string;
  type: string;
  source: NotificationSource;
  scope: NotificationScope;
  delivery_status: NotificationDeliveryStatus;
  metadata?: NotificationMetadata | null;
  scheduled_at?: string | Date | null;
  sent_at?: string | Date | null;
  created_by_id?: string | null;
  created_at: string | Date;
  updated_at: string | Date;
  created_by?: NotificationCreator | null;
  recipients?: NotificationRecipient[];
  _count?: {
    recipients: number;
  };
}

export interface AdminNotificationQueryParams {
  page?: number;
  limit?: number;
  q?: string;
  type?: string;
  source?: NotificationSource;
  scope?: NotificationScope;
  delivery_status?: NotificationDeliveryStatus;
}

export interface CreateAdminNotificationPayload {
  title: string;
  content: string;
  type: string;
  scope: NotificationScope;
  target_roles?: NotificationUserRole[];
  target_user_ids?: string[];
  scheduled_at?: string;
  metadata?: Record<string, unknown>;
}

export interface PaginatedAdminNotificationsResponse {
  success: boolean;
  data: Notification[];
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
