import { useAuth } from '@/app/features/auth/hooks/use-auth';
import {
  type InboxNotification,
  useInboxNotifications,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useUnreadNotificationCount,
} from '@/app/features/notifications/hooks/use-notifications';
import { useMounted } from '@/app/hooks/use-mounted';
import {
  getNotificationCategory,
  getNotificationCategoryLabel,
  getNotificationContentText,
  getNotificationHref,
  getNotificationTimeLabel,
  getNotificationTypeLabel,
} from '@/app/utils/helper';
import { cn } from '@/lib/utils';
import { Button } from '@repo/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/popover';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@repo/ui/tabs';
import {
  Bell,
  BellRing,
  Boxes,
  Loader2,
  LogOut,
  RefreshCw,
  Settings,
  Settings2,
  ShoppingBag,
  X,
  UserCircle,
  UserCircle2,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';

type NotificationListProps = {
  items: InboxNotification[];
  emptyIcon: React.ComponentType<{ className?: string }>;
  emptyMessage: string;
  icon: React.ComponentType<{ className?: string }>;
  iconClassName: string;
  unreadDotClassName: string;
  unreadItemClassName: string;
  withOrderBorders?: boolean;
  onClose: () => void;
  onMarkRead: (notificationId: string) => void;
  isLoading: boolean;
  isFullscreen: boolean;
};

function NotificationList({
  items,
  emptyIcon: EmptyIcon,
  emptyMessage,
  icon: ItemIcon,
  iconClassName,
  unreadDotClassName,
  unreadItemClassName,
  withOrderBorders = false,
  onClose,
  onMarkRead,
  isLoading,
  isFullscreen,
}: NotificationListProps) {
  return (
    <div className={cn('overflow-y-auto', isFullscreen ? 'h-full' : 'max-h-88')}>
      {isLoading ? (
        <div className="flex items-center justify-center gap-2 px-4 py-10 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading notifications...
        </div>
      ) : items.length > 0 ? (
        items.map((item, index) => (
          <Link
            key={item.id}
            href={getNotificationHref(item)}
            onClick={() => {
              onClose();
              if (item.status === 'UNREAD') {
                onMarkRead(item.notification_id);
              }
            }}
            className={cn(
              'flex items-start gap-3 px-4 py-3 transition-colors',
              withOrderBorders && index !== items.length - 1
                ? 'border-b border-b-gray-200 hover:bg-white'
                : 'border-b hover:bg-accent/40',
              item.status === 'UNREAD' && unreadItemClassName,
            )}
          >
            <div
              className={cn(
                'mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
                iconClassName,
              )}
            >
              <ItemIcon className="h-5 w-5" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-foreground">
                {getNotificationTypeLabel(item.notification.type)}
              </p>
              <p className="mt-1 line-clamp-2 text-sm leading-6 text-muted-foreground">
                {getNotificationContentText(item.notification.content)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {getNotificationTimeLabel(item.created_at)}
              </p>
            </div>

            {item.status === 'UNREAD' ? (
              <span className={cn('mt-2 h-2.5 w-2.5 shrink-0 rounded-full', unreadDotClassName)} />
            ) : null}
          </Link>
        ))
      ) : (
        <div className="flex flex-col items-center justify-center gap-3 px-4 py-10 text-center text-sm text-muted-foreground">
          <EmptyIcon className="h-10 w-10 text-muted-foreground/60" />
          <p>{emptyMessage}</p>
        </div>
      )}
    </div>
  );
}

export default function NavHeader() {
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isNotificationFullscreen, setIsNotificationFullscreen] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const notificationTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const mounted = useMounted();

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 1023px)');
    const syncNotificationLayout = () => {
      setIsNotificationFullscreen(mediaQuery.matches);
    };

    syncNotificationLayout();
    mediaQuery.addEventListener('change', syncNotificationLayout);

    return () => {
      mediaQuery.removeEventListener('change', syncNotificationLayout);
    };
  }, []);

  useEffect(() => {
    if (!isNotificationFullscreen || !isNotificationOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isNotificationFullscreen, isNotificationOpen]);

  const { user, logout } = useAuth();
  const {
    data: inboxData,
    isLoading: isNotificationsLoading,
    isFetching: isNotificationsFetching,
    refetch: refetchInboxNotifications,
  } = useInboxNotifications({ page: 1, limit: 10 });

  const { data: unreadCount = 0, refetch: refetchUnreadCount } = useUnreadNotificationCount();
  const markAllAsRead = useMarkAllNotificationsRead();
  const markAsRead = useMarkNotificationRead();

  const inboxNotifications = useMemo(() => inboxData?.data ?? [], [inboxData?.data]);
  const orderNotifications = useMemo(
    () =>
      inboxNotifications.filter((item) => getNotificationCategory(item.notification) === 'orders'),
    [inboxNotifications],
  );
  const operationNotifications = useMemo(
    () =>
      inboxNotifications.filter(
        (item) => getNotificationCategory(item.notification) === 'operations',
      ),
    [inboxNotifications],
  );

  const handleMouseEnter = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setIsOpen(true);
  };

  const handleMouseLeave = () => {
    timeoutRef.current = setTimeout(() => {
      setIsOpen(false);
    }, 150);
  };

  const handleReloadNotifications = async () => {
    await Promise.all([refetchInboxNotifications(), refetchUnreadCount()]);
  };

  const handleNotificationMouseEnter = () => {
    if (isNotificationFullscreen) return;
    if (notificationTimeoutRef.current) clearTimeout(notificationTimeoutRef.current);
    setIsNotificationOpen(true);
  };

  const handleNotificationMouseLeave = () => {
    if (isNotificationFullscreen) return;
    notificationTimeoutRef.current = setTimeout(() => {
      setIsNotificationOpen(false);
    }, 150);
  };

  const closeNotifications = () => setIsNotificationOpen(false);
  const isNotificationLoading = isNotificationsLoading || isNotificationsFetching;

  const notificationActions = (
    <div className="flex w-full flex-wrap items-center justify-end gap-3">
      <Button
        variant="ghost"
        size="sm"
        className="h-8 gap-2 px-2 text-sm font-medium hover:cursor-pointer"
        onClick={handleReloadNotifications}
        disabled={isNotificationsFetching}
      >
        <RefreshCw className={cn('h-4 w-4', isNotificationsFetching && 'animate-spin')} />
        Reload
      </Button>
      <Button
        variant="link"
        className="h-auto p-0 text-sm font-medium hover:cursor-pointer"
        onClick={() => markAllAsRead.mutate()}
        disabled={unreadCount === 0 || markAllAsRead.isPending}
      >
        {markAllAsRead.isPending ? 'Updating...' : 'Mark all as read'}
      </Button>
    </div>
  );

  const notificationPanel = (
    <>
      <div className="border-b bg-gray-50 px-4 py-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
              Notification center
            </p>
            <div className="mt-1 flex items-center gap-2">
              <h3 className="text-xl font-semibold leading-none text-foreground">Notifications</h3>
              <span className="rounded-full bg-muted px-2 py-0.5 text-sm font-medium text-muted-foreground">
                {unreadCount}
              </span>
            </div>
          </div>
          {isNotificationFullscreen ? (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0"
              onClick={closeNotifications}
              aria-label="Close notifications"
            >
              <X className="h-4 w-4" />
            </Button>
          ) : null}
        </div>
        <div className="mt-3">{notificationActions}</div>
      </div>

      <Tabs defaultValue="orders" className="flex min-h-0 flex-1 flex-col">
        <div className="border-b px-3 py-2">
          <TabsList className="grid h-auto w-full grid-cols-3 bg-transparent p-0">
            <TabsTrigger
              value="orders"
              className="min-w-0 rounded-none border-b-2 border-transparent px-2 py-2 text-xs data-[state=active]:border-primary data-[state=active]:bg-transparent sm:px-3 sm:text-sm"
            >
              <span className="truncate">{getNotificationCategoryLabel('orders')}</span>
              {orderNotifications.length > 0 ? (
                <span className="ml-1 rounded-full bg-gray-200 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-destructive-foreground">
                  {orderNotifications.length}
                </span>
              ) : null}
            </TabsTrigger>
            <TabsTrigger
              value="operations"
              className="min-w-0 rounded-none border-b-2 border-transparent px-2 py-2 text-xs data-[state=active]:border-primary data-[state=active]:bg-transparent sm:px-3 sm:text-sm"
            >
              <span className="truncate">{getNotificationCategoryLabel('operations')}</span>
            </TabsTrigger>
            <TabsTrigger
              value="all"
              className="min-w-0 rounded-none border-b-2 border-transparent px-2 py-2 text-xs data-[state=active]:border-primary data-[state=active]:bg-transparent sm:px-3 sm:text-sm"
            >
              <span className="truncate">{getNotificationCategoryLabel('all')}</span>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="orders" className="mt-0 min-h-0 flex-1">
          <NotificationList
            items={orderNotifications}
            emptyIcon={BellRing}
            emptyMessage="No order updates yet."
            icon={ShoppingBag}
            iconClassName="bg-primary/10 text-primary"
            unreadDotClassName="bg-primary"
            unreadItemClassName="bg-gray-50"
            withOrderBorders
            onClose={closeNotifications}
            onMarkRead={(notificationId) => markAsRead.mutate(notificationId)}
            isLoading={isNotificationLoading}
            isFullscreen={isNotificationFullscreen}
          />
        </TabsContent>

        <TabsContent value="operations" className="mt-0 min-h-0 flex-1">
          <NotificationList
            items={operationNotifications}
            emptyIcon={Settings2}
            emptyMessage="No new operational notifications."
            icon={Settings2}
            iconClassName="bg-amber-100 text-amber-700"
            unreadDotClassName="bg-amber-500"
            unreadItemClassName="bg-amber-50/80"
            onClose={closeNotifications}
            onMarkRead={(notificationId) => markAsRead.mutate(notificationId)}
            isLoading={isNotificationLoading}
            isFullscreen={isNotificationFullscreen}
          />
        </TabsContent>

        <TabsContent value="all" className="mt-0 min-h-0 flex-1">
          <NotificationList
            items={inboxNotifications}
            emptyIcon={BellRing}
            emptyMessage="No notifications available right now."
            icon={Boxes}
            iconClassName="bg-slate-100 text-slate-700"
            unreadDotClassName="bg-slate-500"
            unreadItemClassName="bg-muted/40"
            onClose={closeNotifications}
            onMarkRead={(notificationId) => markAsRead.mutate(notificationId)}
            isLoading={isNotificationLoading}
            isFullscreen={isNotificationFullscreen}
          />
        </TabsContent>
      </Tabs>

      <div className="border-t px-4 py-3 text-center">
        <Link
          href="/notifications"
          className="text-sm font-medium text-primary transition-opacity hover:opacity-80"
          onClick={closeNotifications}
        >
          View all notifications
        </Link>
      </div>
    </>
  );

  return (
    <>
      <div className="flex shrink-0 items-center gap-1 sm:gap-2 md:gap-4">
        <Popover open={isNotificationOpen} onOpenChange={setIsNotificationOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              onMouseEnter={handleNotificationMouseEnter}
              onMouseLeave={handleNotificationMouseLeave}
              onClick={(event) => {
                event.preventDefault();
                setIsNotificationOpen(true);
              }}
              className="relative text-muted-foreground hover:text-primary transition-colors cursor-pointer"
              aria-label="Open notifications"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 ? (
                <span className="absolute -right-0.5 -top-0.5 rounded-full bg-gray-200 px-1.5 py-0.5 text-xs font-semibold leading-none text-destructive-foreground">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              ) : null}
            </Button>
          </PopoverTrigger>
          {isNotificationFullscreen && isNotificationOpen ? (
            <div className="fixed inset-0 z-50 flex h-[100dvh] w-screen flex-col overflow-hidden overscroll-none bg-popover text-popover-foreground">
              {notificationPanel}
            </div>
          ) : null}
          {!isNotificationFullscreen ? (
            <PopoverContent
              onMouseEnter={handleNotificationMouseEnter}
              onMouseLeave={handleNotificationMouseLeave}
              className="flex max-h-[100dvh] w-[calc(100vw-1rem)] max-w-lg flex-col overflow-hidden rounded-md border p-0 sm:w-lg"
              align="end"
              sideOffset={12}
            >
              {notificationPanel}
            </PopoverContent>
          ) : null}
        </Popover>

        <div className="mx-1 hidden h-8 w-px bg-border md:mx-2 md:block" />

        <div className="relative" onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
          {mounted && (
            <Popover open={isOpen} onOpenChange={setIsOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  className="flex items-center gap-2 rounded-lg px-2 transition-all hover:bg-muted/50 cursor-pointer md:gap-3"
                >
                  <div className="hidden flex-col items-end md:flex">
                    <span className="text-sm font-semibold leading-none">
                      {user?.username || user?.email || 'Admin User'}
                    </span>
                    <span className="text-xs text-muted-foreground uppercase tracking-tight">
                      {user?.role || 'Administrator'}
                    </span>
                  </div>
                  <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20">
                    <UserCircle className="h-6 w-6 text-primary" />
                  </div>
                </Button>
              </PopoverTrigger>
              <PopoverContent
                className="w-56 p-1 mr-4"
                align="end"
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
              >
                <div className="px-3 py-2 border-b mb-1">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Account
                  </p>
                </div>

                <Link href="/settings/profile" onClick={() => setIsOpen(false)}>
                  <Button
                    variant="ghost"
                    className="w-full justify-start gap-2 text-sm font-medium h-9 cursor-pointer hover:bg-accent"
                  >
                    <Settings className="h-4 w-4 text-muted-foreground" />
                    Settings
                  </Button>
                </Link>

                <div className="h-px bg-border my-1" />

                <Button
                  variant="ghost"
                  onClick={() => logout.mutate()}
                  disabled={logout.isPending}
                  className="w-full justify-start gap-2 text-sm font-medium h-9 cursor-pointer text-destructive hover:text-destructive hover:bg-destructive/10"
                >
                  <LogOut className="h-4 w-4" />
                  {logout.isPending ? 'Logging out...' : 'Logout'}
                </Button>
              </PopoverContent>
            </Popover>
          )}

          {!mounted && (
            <Button
              variant="ghost"
              className="flex items-center gap-2 rounded-lg px-2 transition-all hover:bg-muted/50 cursor-pointer md:gap-3"
            >
              <div className="hidden flex-col items-end md:flex">
                <span className="text-sm font-semibold leading-none">Loading...</span>
                <span className="text-xs text-muted-foreground uppercase tracking-tight">---</span>
              </div>
              <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20">
                <UserCircle2 className="h-6 w-6 text-primary" />
              </div>
            </Button>
          )}
        </div>
      </div>
    </>
  );
}
