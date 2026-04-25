'use client';

import { useAuthStore } from '@/app/(shop)/store/useAuthStore';
import {
  useInboxNotifications,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useUnreadNotificationCount,
} from '@/app/hooks/useNotifications';
import { cn } from '@/lib/utils';
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/popover';
import { Bell, CheckCheck, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  getNotificationContentText,
  getNotificationHref,
  getNotificationTimeLabel,
  getNotificationTypeLabel,
} from './notification-utils';

export default function NotificationBell() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const [open, setOpen] = useState(false);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { data: unreadCount = 0 } = useUnreadNotificationCount();
  const { data: inboxData, isLoading, isFetching } = useInboxNotifications({ page: 1, limit: 6 });
  const markAsRead = useMarkNotificationRead();
  const markAllAsRead = useMarkAllNotificationsRead();

  const notifications = useMemo(() => inboxData?.data ?? [], [inboxData?.data]);

  const handleMouseEnter = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
    }
    setOpen(true);
  };

  const handleMouseLeave = () => {
    closeTimeoutRef.current = setTimeout(() => {
      setOpen(false);
    }, 150);
  };

  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current) {
        clearTimeout(closeTimeoutRef.current);
      }
    };
  }, []);

  if (!isAuthenticated) {
    return null;
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          onClick={(event) => {
            event.preventDefault();
            setOpen(true);
          }}
          className="group hover:cursor-pointer relative flex items-center gap-2.5 border-none bg-transparent p-0 outline-none"
          aria-label="Open notifications"
        >
          <span className="hidden text-xs font-semibold tracking-widest text-gray-900/60 uppercase transition-colors group-hover:text-primary-400 lg:block">
            Alerts
          </span>
          <span className="relative flex items-center justify-center">
            <span className="p-1.5 text-gray-900/60 transition-all duration-500 ease-in-out group-hover:scale-105 group-hover:text-primary-400">
              <Bell
                size={22}
                strokeWidth={1.2}
                className={cn(
                  'transition-all duration-500 ease-in-out',
                  unreadCount > 0 && 'fill-primary-50 text-primary-400',
                )}
              />
            </span>
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-2 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-primary-400 px-1.25 text-[9.5px] font-bold text-white shadow-md ring-2 ring-white transition-all duration-500 group-hover:scale-110">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </span>
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="w-[min(92vw,380px)] overflow-hidden rounded-md border-zinc-100 bg-white p-0 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-3">
          <div>
            <p className="text-sm font-semibold tracking-widest text-primary-400 uppercase">
              Notifications
            </p>
            <p className="text-xs font-medium text-zinc-400">
              {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => markAllAsRead.mutate()}
            disabled={unreadCount === 0 || markAllAsRead.isPending}
            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-primary-400 transition-colors hover:bg-primary-50 disabled:pointer-events-none disabled:opacity-40"
          >
            <CheckCheck size={14} />
            Read all
          </button>
        </div>

        <div className="max-h-105 overflow-y-auto">
          {isLoading || isFetching ? (
            <div className="flex items-center justify-center gap-2 px-4 py-10 text-sm font-medium text-zinc-400">
              <Loader2 size={16} className="animate-spin" />
              Loading notifications...
            </div>
          ) : notifications.length > 0 ? (
            notifications.map((item) => (
              <Link
                key={item.id}
                href={getNotificationHref(item)}
                onClick={() => {
                  setOpen(false);
                  if (item.status === 'UNREAD') {
                    markAsRead.mutate(item.notification_id);
                  }
                }}
                className={cn(
                  'block border-b border-zinc-50 px-4 py-3 transition-colors hover:bg-primary-50/40',
                  item.status === 'UNREAD' && 'bg-primary-50/30',
                )}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={cn(
                      'mt-1 h-2 w-2 shrink-0 rounded-full',
                      item.status === 'UNREAD' ? 'bg-primary-400' : 'bg-zinc-200',
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex items-center justify-between gap-3">
                      <span className="truncate text-xs font-semibold tracking-widest text-primary-400 uppercase">
                        {getNotificationTypeLabel(item.notification.type)}
                      </span>
                      <span className="shrink-0 text-[11px] font-medium text-zinc-400">
                        {getNotificationTimeLabel(item.created_at)}
                      </span>
                    </div>
                    <p className="truncate text-sm font-semibold text-zinc-900">
                      {item.notification.title}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs leading-5 font-medium text-zinc-500">
                      {getNotificationContentText(item.notification.content)}
                    </p>
                  </div>
                </div>
              </Link>
            ))
          ) : (
            <div className="px-4 py-10 text-center">
              <Bell size={28} className="mx-auto mb-3 text-zinc-300" />
              <p className="text-sm font-semibold text-zinc-700">No notifications yet</p>
              <p className="mt-1 text-xs font-medium text-zinc-400">
                Order updates will appear here.
              </p>
            </div>
          )}
        </div>

        <Link
          href="/profile/notifications"
          onClick={() => setOpen(false)}
          className="block border-t border-zinc-100 px-4 py-3 text-center text-xs font-semibold tracking-widest text-primary-400 uppercase transition-colors hover:bg-primary-50"
        >
          View all notifications
        </Link>
      </PopoverContent>
    </Popover>
  );
}
