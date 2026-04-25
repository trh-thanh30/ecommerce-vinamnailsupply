'use client';

import {
  getNotificationContentText,
  getNotificationHref,
  getNotificationTimeLabel,
  getNotificationTypeLabel,
} from '@/app/components/notifications/notification-utils';
import { useDebounce } from '@/app/hooks/useDebounce';
import type { InboxNotification } from '@/app/hooks/useNotifications';
import {
  useInboxNotifications,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
} from '@/app/hooks/useNotifications';
import { cn } from '@/lib/utils';
import type { NotificationReadStatus } from '@repo/shared';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@repo/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { Bell, CheckCheck, ExternalLink, Loader2, Search } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

const statusOptions: Array<{ label: string; value: NotificationReadStatus | 'ALL' }> = [
  { label: 'All', value: 'ALL' },
  { label: 'Unread', value: 'UNREAD' },
  { label: 'Read', value: 'READ' },
];

export default function NotificationsView() {
  const [status, setStatus] = useState<NotificationReadStatus | undefined>();
  const [search, setSearch] = useState('');
  const [selectedNotification, setSelectedNotification] = useState<InboxNotification | null>(null);
  const debouncedSearch = useDebounce(search.trim(), 400);
  const { data, isLoading, isFetching } = useInboxNotifications({
    page: 1,
    limit: 30,
    status,
    q: debouncedSearch || undefined,
  });
  const markAsRead = useMarkNotificationRead();
  const markAllAsRead = useMarkAllNotificationsRead();

  const notifications = data?.data ?? [];
  const hasUnread = notifications.some((item) => item.status === 'UNREAD');
  const selectedHref = selectedNotification ? getNotificationHref(selectedNotification) : undefined;

  const handleOpenNotification = (item: InboxNotification) => {
    if (item.status === 'UNREAD') {
      setSelectedNotification({
        ...item,
        status: 'READ',
        read_at: item.read_at ?? new Date().toISOString(),
      });
      markAsRead.mutate(item.notification_id);
      return;
    }

    setSelectedNotification(item);
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-20">
      <div className="flex w-full flex-col justify-between gap-6 border-b border-zinc-100 pb-8 lg:flex-row lg:items-end">
        <div className="space-y-2">
          <h1 className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-primary-400">
            <Bell className="text-primary-400" size={32} />
            Notifications
          </h1>
          <p className="text-sm font-medium text-zinc-500">
            Review order updates and account messages from the shop.
          </p>
        </div>

        <button
          type="button"
          onClick={() => markAllAsRead.mutate()}
          disabled={!hasUnread || markAllAsRead.isPending}
          className="inline-flex items-center justify-center gap-2 rounded-full border border-primary-100 bg-white px-5 py-2.5 text-xs font-semibold tracking-widest text-primary-400 uppercase transition-colors hover:bg-primary-50 disabled:pointer-events-none disabled:opacity-40"
        >
          <CheckCheck size={16} />
          Mark all read
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3 -translate-y-1/2 text-zinc-400" size={18} />
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search notifications..."
            className="h-11 w-full rounded-md border border-zinc-100 bg-white py-2 pr-4 pl-10 text-sm shadow-sm transition-all focus:border-primary-400 focus:ring-2 focus:ring-primary-400/20 focus:outline-none"
          />
        </div>

        <Select
          value={status ?? 'ALL'}
          onValueChange={(value) =>
            setStatus(value === 'ALL' ? undefined : (value as NotificationReadStatus))
          }
        >
          <SelectTrigger className="h-11 w-full rounded-md border-zinc-100 bg-white text-primary-400 sm:w-44">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent className="rounded-md border-zinc-100">
            {statusOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading || isFetching ? (
        <div className="flex flex-col items-center justify-center gap-3 py-24 text-zinc-400">
          <Loader2 className="h-8 w-8 animate-spin text-primary-400" />
          <p className="text-sm font-medium">Loading notifications...</p>
        </div>
      ) : notifications.length > 0 ? (
        <div className="overflow-hidden rounded-md border border-zinc-100 bg-white shadow-xs">
          {notifications.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleOpenNotification(item)}
              className={cn(
                'block w-full hover:cursor-pointer border-b border-zinc-50 px-4 py-4 text-left transition-colors last:border-b-0 hover:bg-primary-50/40 sm:px-6',
                item.status === 'UNREAD' && 'bg-primary-50/30',
              )}
            >
              <div className="flex items-start gap-4">
                <span
                  className={cn(
                    'mt-2 h-2.5 w-2.5 shrink-0 rounded-full',
                    item.status === 'UNREAD' ? 'bg-primary-400' : 'bg-zinc-200',
                  )}
                />
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <span className="text-xs font-semibold tracking-widest text-primary-400 uppercase">
                      {getNotificationTypeLabel(item.notification.type)}
                    </span>
                    <span className="text-xs font-medium text-zinc-400">
                      {getNotificationTimeLabel(item.created_at)}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-zinc-900">{item.notification.title}</p>
                  <p className="mt-1 text-sm leading-6 font-medium text-zinc-500">
                    {getNotificationContentText(item.notification.content)}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="rounded-md border border-dashed border-zinc-200 bg-white px-4 py-20 text-center">
          <Bell size={34} className="mx-auto mb-4 text-zinc-300" />
          <p className="text-sm font-semibold text-zinc-800">No notifications found</p>
          <p className="mt-1 text-sm font-medium text-zinc-400">
            Order updates and account messages will appear here.
          </p>
        </div>
      )}

      <Dialog
        open={!!selectedNotification}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedNotification(null);
          }
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-hidden rounded-md border-none p-0 sm:max-w-3xl">
          {selectedNotification && (
            <div className="flex max-h-[90vh] flex-col bg-white">
              <DialogHeader className="border-b border-zinc-100 px-5 py-5 text-left sm:px-6">
                <p className="text-sm font-semibold text-zinc-600">Notification details</p>
                <DialogTitle className="pr-8 text-2xl leading-8 font-semibold tracking-tight text-zinc-950">
                  {selectedNotification.notification.title}
                </DialogTitle>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="rounded-full bg-primary-50 px-3 py-1 text-[11px] font-semibold tracking-widest text-primary-400 uppercase">
                    {getNotificationTypeLabel(selectedNotification.notification.type)}
                  </span>
                  <span className="text-xs font-medium text-zinc-400">
                    {getNotificationTimeLabel(selectedNotification.created_at)}
                  </span>
                </div>
              </DialogHeader>

              <div className="overflow-y-auto px-5 py-5 sm:px-6">
                <div
                  className="prose prose-sm max-w-none text-sm leading-7 text-zinc-700 prose-p:my-3 prose-ul:my-4 prose-li:my-2 prose-strong:text-zinc-950"
                  dangerouslySetInnerHTML={{ __html: selectedNotification.notification.content }}
                />
              </div>

              <div className="flex flex-col gap-3 border-t border-zinc-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <p className="text-xs font-medium text-zinc-400">
                  {selectedNotification.read_at
                    ? `Read at: ${new Date(selectedNotification.read_at).toLocaleString('en-GB')}`
                    : 'Marked as read'}
                </p>
                {selectedHref && selectedHref !== '/profile/notifications' && (
                  <Link
                    href={selectedHref}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-primary-400 px-4 py-2 text-xs font-semibold tracking-widest text-white uppercase transition-colors hover:bg-primary-500"
                  >
                    View related page
                    <ExternalLink size={14} />
                  </Link>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
