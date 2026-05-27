import type { InboxNotification } from '@/app/features/notifications/api/notification.api';
import type { Notification } from '@repo/shared';
import { formatDistanceToNow } from 'date-fns';

function getNotificationHref(item: InboxNotification) {
  const orderCode = item.notification.metadata?.order_code;

  if (typeof orderCode === 'string' && orderCode.length > 0) {
    return `/orders/${orderCode}`;
  }

  return '/notifications';
}

function getNotificationTimeLabel(date: string | Date) {
  return formatDistanceToNow(new Date(date), { addSuffix: true });
}

function decodeHtmlEntities(value: string) {
  return value
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function getNotificationContentText(content?: string | null) {
  if (!content) {
    return '';
  }

  return decodeHtmlEntities(content)
    .replace(/<[^>]*>/g, ' ')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeNotificationType(type?: string | null) {
  return (type || '').trim().toUpperCase();
}

function isOrderNotification(type?: string | null) {
  const normalizedType = normalizeNotificationType(type);
  return normalizedType.includes('ORDER');
}

function isSystemNotification(type?: string | null) {
  const normalizedType = normalizeNotificationType(type);
  return (
    normalizedType.includes('SYSTEM') ||
    normalizedType.includes('ADMIN') ||
    normalizedType.includes('INVENTORY') ||
    normalizedType.includes('STOCK')
  );
}

function getNotificationTypeLabel(type?: string | null) {
  const normalizedType = normalizeNotificationType(type);

  const typeMap: Record<string, string> = {
    ORDER_CREATED: 'New order',
    ADMIN_ORDER_CREATED: 'New order to review',
    ORDER_PAID: 'Order paid',
    ORDER_CONFIRMED: 'Order confirmed',
    ORDER_CANCELLED: 'Order cancelled',
    ORDER_DELIVERED: 'Order delivered',
    SYSTEM: 'System notification',
    SYSTEM_ALERT: 'System alert',
    ADMIN: 'Admin notification',
    INVENTORY_LOW: 'Low inventory alert',
  };

  if (typeMap[normalizedType]) {
    return typeMap[normalizedType];
  }

  if (normalizedType.length === 0) {
    return 'General notification';
  }

  return normalizedType
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function getNotificationCategory(notification: Pick<Notification, 'type' | 'source'>) {
  if (isOrderNotification(notification.type)) {
    return 'orders';
  }

  if (notification.source === 'SYSTEM' || isSystemNotification(notification.type)) {
    return 'operations';
  }

  return 'all';
}

function getNotificationCategoryLabel(category: 'orders' | 'operations' | 'all') {
  const labels = {
    orders: 'Orders',
    operations: 'Operations',
    all: 'All',
  };

  return labels[category];
}

function getNotificationSourceLabel(source: Notification['source']) {
  const labels: Record<Notification['source'], string> = {
    ADMIN: 'Admin',
    SYSTEM: 'System',
  };

  return labels[source];
}

function getNotificationScopeLabel(scope: Notification['scope']) {
  const labels: Record<Notification['scope'], string> = {
    ALL: 'All users',
    ROLE: 'By role',
    USER: 'Specific users',
  };

  return labels[scope];
}

function getNotificationDeliveryStatusLabel(status: Notification['delivery_status']) {
  const labels: Record<Notification['delivery_status'], string> = {
    SENT: 'Sent',
    SCHEDULED: 'Scheduled',
  };

  return labels[status];
}

function splitList(value: string) {
  return value
    .split(/[,\n]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function splitLines(value: string) {
  return value
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function attributesToText(attributes: Record<string, string>) {
  return Object.entries(attributes)
    .map(([name, value]) => `${name}: ${value}`)
    .join('\n');
}

function textToAttributes(value: string) {
  return Object.fromEntries(
    splitLines(value)
      .map((line) => {
        const [name, ...valueParts] = line.split(':');
        return [name?.trim(), valueParts.join(':').trim()];
      })
      .filter(([name, optionValue]) => name && optionValue),
  );
}

export {
  attributesToText,
  getNotificationCategory,
  getNotificationCategoryLabel,
  getNotificationContentText,
  getNotificationDeliveryStatusLabel,
  getNotificationHref,
  getNotificationScopeLabel,
  getNotificationSourceLabel,
  getNotificationTimeLabel,
  getNotificationTypeLabel,
  splitLines,
  splitList,
  textToAttributes,
};
