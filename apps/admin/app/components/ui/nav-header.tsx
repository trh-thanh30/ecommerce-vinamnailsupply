import { useAuth } from '@/app/features/auth/hooks/use-auth';
import {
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
  Settings,
  Settings2,
  ShoppingBag,
  UserCircle,
  UserCircle2,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useRef, useState } from 'react';

export default function NavHeader() {
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const mounted = useMounted();

  const { user, logout } = useAuth();
  const {
    data: inboxData,
    isLoading: isNotificationsLoading,
    isFetching: isNotificationsFetching,
  } = useInboxNotifications({ page: 1, limit: 10 });

  const { data: unreadCount = 0 } = useUnreadNotificationCount();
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
    }, 150); // 150ms delay to move from trigger to content
  };

  return (
    <>
      <div className="flex shrink-0 items-center gap-1 sm:gap-2 md:gap-4">
        <Popover open={isNotificationOpen} onOpenChange={setIsNotificationOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="relative text-muted-foreground hover:text-primary transition-colors cursor-pointer"
              aria-label="Open notifications"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 ? (
                <span className="absolute -right-0.5 -top-0.5  rounded-full bg-gray-200 px-1.5 py-0.5 text-xs font-semibold leading-none text-destructive-foreground">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              ) : null}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-lg p-0" align="end" sideOffset={12}>
            <div className="border-b bg-gray-50 px-4 py-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
                    Notification center
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <h3 className="text-xl font-semibold leading-none text-foreground">
                      Notifications
                    </h3>
                    <span className="rounded-full bg-muted px-2 py-0.5 text-sm font-medium text-muted-foreground">
                      {unreadCount}
                    </span>
                  </div>
                </div>

                <Button
                  variant="link"
                  className="h-auto p-0 text-sm font-medium hover:cursor-pointer"
                  onClick={() => markAllAsRead.mutate()}
                  disabled={unreadCount === 0 || markAllAsRead.isPending}
                >
                  {markAllAsRead.isPending ? 'Updating...' : 'Mark all as read'}
                </Button>
              </div>
            </div>

            <Tabs defaultValue="orders" className="w-full">
              <div className="border-b px-3 py-2">
                <TabsList className="grid h-auto w-full grid-cols-3 bg-transparent p-0">
                  <TabsTrigger
                    value="orders"
                    className="rounded-none border-b-2 border-transparent px-3 py-2 text-sm data-[state=active]:border-primary data-[state=active]:bg-transparent"
                  >
                    {getNotificationCategoryLabel('orders')}
                    {orderNotifications.length > 0 ? (
                      <span className="ml-1 rounded-full bg-gray-200 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-destructive-foreground">
                        {orderNotifications.length}
                      </span>
                    ) : null}
                  </TabsTrigger>
                  <TabsTrigger
                    value="operations"
                    className="rounded-none border-b-2 border-transparent px-3 py-2 text-sm data-[state=active]:border-primary data-[state=active]:bg-transparent"
                  >
                    {getNotificationCategoryLabel('operations')}
                  </TabsTrigger>
                  <TabsTrigger
                    value="all"
                    className="rounded-none border-b-2 border-transparent px-3 py-2 text-sm data-[state=active]:border-primary data-[state=active]:bg-transparent"
                  >
                    {getNotificationCategoryLabel('all')}
                  </TabsTrigger>
                </TabsList>
              </div>

              <TabsContent value="orders" className="mt-0">
                <div className="max-h-88 overflow-y-auto">
                  {isNotificationsLoading || isNotificationsFetching ? (
                    <div className="flex items-center justify-center gap-2 px-4 py-10 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Loading notifications...
                    </div>
                  ) : orderNotifications.length > 0 ? (
                    orderNotifications.map((item, indx) => (
                      <Link
                        key={item.id}
                        href={getNotificationHref(item)}
                        onClick={() => {
                          setIsNotificationOpen(false);
                          if (item.status === 'UNREAD') {
                            markAsRead.mutate(item.notification_id);
                          }
                        }}
                        className={cn(
                          `flex items-start gap-3 ${indx !== orderNotifications.length - 1 ? 'border-b border-b-gray-200' : ''} px-4 py-3 transition-colors duration-300 hover:bg-white`,
                          item.status === 'UNREAD' && 'bg-gray-50',
                        )}
                      >
                        <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                          <ShoppingBag className="h-5 w-5" />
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
                          <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-primary" />
                        ) : null}
                      </Link>
                    ))
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-3 px-4 py-10 text-center text-sm text-muted-foreground">
                      <BellRing className="h-10 w-10 text-muted-foreground/60" />
                      <p>No order updates yet.</p>
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="operations" className="mt-0">
                <div className="max-h-88 overflow-y-auto">
                  {isNotificationsLoading || isNotificationsFetching ? (
                    <div className="flex items-center justify-center gap-2 px-4 py-10 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Loading notifications...
                    </div>
                  ) : operationNotifications.length > 0 ? (
                    operationNotifications.map((item) => (
                      <Link
                        key={item.id}
                        href={getNotificationHref(item)}
                        onClick={() => {
                          setIsNotificationOpen(false);
                          if (item.status === 'UNREAD') {
                            markAsRead.mutate(item.notification_id);
                          }
                        }}
                        className={cn(
                          'flex items-start gap-3 border-b px-4 py-3 transition-colors hover:bg-accent/40',
                          item.status === 'UNREAD' && 'bg-amber-50/80',
                        )}
                      >
                        <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                          <Settings2 className="h-5 w-5" />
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
                          <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-amber-500" />
                        ) : null}
                      </Link>
                    ))
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-3 px-4 py-10 text-center text-sm text-muted-foreground">
                      <Settings2 className="h-10 w-10 text-muted-foreground/60" />
                      <p>No new operational notifications.</p>
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="all" className="mt-0">
                <div className="max-h-88 overflow-y-auto">
                  {isNotificationsLoading || isNotificationsFetching ? (
                    <div className="flex items-center justify-center gap-2 px-4 py-10 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Loading notifications...
                    </div>
                  ) : inboxNotifications.length > 0 ? (
                    inboxNotifications.map((item) => (
                      <Link
                        key={item.id}
                        href={getNotificationHref(item)}
                        onClick={() => {
                          setIsNotificationOpen(false);
                          if (item.status === 'UNREAD') {
                            markAsRead.mutate(item.notification_id);
                          }
                        }}
                        className={cn(
                          'flex items-start gap-3 border-b px-4 py-3 transition-colors hover:bg-accent/40',
                          item.status === 'UNREAD' && 'bg-muted/40',
                        )}
                      >
                        <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700">
                          <Boxes className="h-5 w-5" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold text-foreground">
                              {getNotificationTypeLabel(item.notification.type)}
                            </p>
                          </div>
                          <p className="mt-1 line-clamp-2 text-sm leading-6 text-muted-foreground">
                            {getNotificationContentText(item.notification.content)}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {getNotificationTimeLabel(item.created_at)}
                          </p>
                        </div>

                        {item.status === 'UNREAD' ? (
                          <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-slate-500" />
                        ) : null}
                      </Link>
                    ))
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-3 px-4 py-10 text-center text-sm text-muted-foreground">
                      <BellRing className="h-10 w-10 text-muted-foreground/60" />
                      <p>No notifications available right now.</p>
                    </div>
                  )}
                </div>
              </TabsContent>
            </Tabs>

            <div className="border-t px-4 py-3 text-center">
              <Link
                href="/notifications"
                className="text-sm font-medium text-primary transition-opacity hover:opacity-80"
                onClick={() => setIsNotificationOpen(false)}
              >
                View all notifications
              </Link>
            </div>
          </PopoverContent>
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

                <Link href="/settings" onClick={() => setIsOpen(false)}>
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
