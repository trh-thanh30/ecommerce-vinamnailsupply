import type { InboxNotification } from '@/app/hooks/useNotifications';
import type { Notification } from '@repo/shared';

export function getNotificationHref(item: InboxNotification | Notification) {
  const notification = 'notification' in item ? item.notification : item;
  const metadata = notification.metadata ?? {};
  const orderCode = typeof metadata.order_code === 'string' ? metadata.order_code : undefined;

  if (notification.type.includes('ORDER')) {
    return orderCode ? `/profile/orders/${encodeURIComponent(orderCode)}` : '/profile/orders';
  }

  return '/profile/notifications';
}

export function getNotificationTypeLabel(type: string) {
  if (type === 'ORDER_CREATED') return 'Order created';
  if (type === 'ADMIN_ORDER_CREATED') return 'New order';
  if (type === 'ORDER_CANCELLED') return 'Order cancelled';
  if (type.includes('ORDER')) return 'Order update';

  return type
    .split('_')
    .filter(Boolean)
    .map((part) => part[0] + part.slice(1).toLowerCase())
    .join(' ');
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

export function getNotificationContentText(content?: string | null) {
  if (!content) {
    return '';
  }

  return decodeHtmlEntities(content)
    .replace(/<[^>]*>/g, ' ')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getNotificationTimeLabel(value: string | Date) {
  const date = new Date(value);
  const diffMs = date.getTime() - Date.now();
  const absMs = Math.abs(diffMs);
  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;

  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

  if (absMs < minute) return 'Just now';
  if (absMs < hour) return rtf.format(Math.round(diffMs / minute), 'minute');
  if (absMs < day) return rtf.format(Math.round(diffMs / hour), 'hour');
  if (absMs < 7 * day) return rtf.format(Math.round(diffMs / day), 'day');

  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
