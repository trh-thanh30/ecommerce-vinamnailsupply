'use client';
import { TableFilterSelect } from '@/app/components/data-table/table-filters';

import type { Column } from '@/app/components/data-table/data-table';
import { DataTableCard } from '@/app/components/data-table/data-table-card';
import ListLayOut from '@/app/components/layout/list';
import { useAdminNotifications } from '@/app/features/notifications/hooks/use-notifications';
import { useDebounce } from '@/app/hooks/use-debounce';
import { useTableControls } from '@/app/hooks/use-table-controls';
import {
  getNotificationDeliveryStatusLabel,
  getNotificationContentText,
  getNotificationScopeLabel,
  getNotificationSourceLabel,
  getNotificationTypeLabel,
} from '@/app/utils/helper';
import { formatDate, type Notification } from '@repo/shared';
import { Badge } from '@/app/components/Badge';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Select, SelectContent, SelectItem, SelectValue } from '@repo/ui/select';
import { BellRing, CalendarClock, Plus, Send } from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';

function ScopeBadge({ scope }: { scope: Notification['scope'] }) {
  return <Badge variant="outline">{getNotificationScopeLabel(scope)}</Badge>;
}

function DeliveryBadge({ status }: { status: Notification['delivery_status'] }) {
  return (
    <Badge variant={status === 'SENT' ? 'success' : 'secondary'}>
      {getNotificationDeliveryStatusLabel(status)}
    </Badge>
  );
}

function SourceBadge({ source }: { source: Notification['source'] }) {
  return <Badge variant="outline">{getNotificationSourceLabel(source)}</Badge>;
}

const HIDDEN_INFO_DETAIL_KEYS = new Set(['order_id', 'customer_id']);

function formatInfoLabel(key: string) {
  return key
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}

function formatInfoValue(value: unknown): string {
  if (value === null || value === undefined || value === '') {
    return 'N/A';
  }

  if (Array.isArray(value)) {
    return value.length > 0 ? value.map(formatInfoValue).join(', ') : 'N/A';
  }

  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No';
  }

  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);

    return entries.length > 0
      ? entries.map(([key, item]) => `${formatInfoLabel(key)}: ${formatInfoValue(item)}`).join('; ')
      : 'N/A';
  }

  return String(value);
}

export function NotificationListView() {
  const {
    currentPage,
    pageSize,
    searchQuery,
    filters,
    setCurrentPage,
    setPageSize,
    setSearchQuery,
    setFilters,
  } = useTableControls();

  const debouncedSearch = useDebounce(searchQuery, 400);

  const { data, isLoading, isFetching } = useAdminNotifications({
    q: debouncedSearch || undefined,
    page: currentPage,
    limit: pageSize,
    source: (filters.source as Notification['source'] | undefined) || undefined,
    scope: (filters.scope as Notification['scope'] | undefined) || undefined,
    delivery_status:
      (filters.delivery_status as Notification['delivery_status'] | undefined) || undefined,
  });

  const notifications = useMemo(() => data?.data ?? [], [data?.data]);
  const totalItems = data?.pagination?.total ?? 0;
  const totalPages = data?.pagination?.totalPages ?? 1;
  const sentCount = notifications.filter(
    (notification) => notification.delivery_status === 'SENT',
  ).length;
  const scheduledCount = notifications.filter(
    (notification) => notification.delivery_status === 'SCHEDULED',
  ).length;

  const columns: Column<Notification>[] = [
    {
      header: 'Notification',
      accessorKey: 'title',
      cell: (notification) => (
        <div className="max-w-80 space-y-1">
          <p className="truncate text-sm font-medium text-foreground">{notification.title}</p>
          <p className="line-clamp-2 text-xs text-foreground/70">
            {getNotificationContentText(notification.content)}
          </p>
        </div>
      ),
    },
    {
      header: 'Type',
      accessorKey: 'type',
      cell: (notification) => (
        <span className="text-xs font-normal text-foreground/70">
          {getNotificationTypeLabel(notification.type)}
        </span>
      ),
    },
    {
      header: 'Audience',
      accessorKey: 'scope',
      cell: (notification) => <ScopeBadge scope={notification.scope} />,
    },
    {
      header: 'Source',
      accessorKey: 'source',
      cell: (notification) => <SourceBadge source={notification.source} />,
    },
    {
      header: 'Status',
      accessorKey: 'delivery_status',
      cell: (notification) => (
        <div className="space-y-1">
          <DeliveryBadge status={notification.delivery_status} />
          <p className="text-[11px] text-foreground/70">
            {notification._count?.recipients ?? 0} recipients
          </p>
        </div>
      ),
    },
    {
      header: 'Created',
      accessorKey: 'created_at',
      cell: (notification) => (
        <div className="space-y-1 text-xs">
          <p className="font-normal">{formatDate(notification.created_at, { showTime: false })}</p>
          <p className="text-xs text-foreground/70">
            {formatDate(notification.created_at, { showTime: true }).split(' ')[1]}
          </p>
        </div>
      ),
    },
  ];

  const renderSubRow = (notification: Notification) => {
    const target = notification.metadata?.target;
    const metadataEntries = Object.entries(notification.metadata ?? {}).filter(
      ([key]) => key !== 'target' && !HIDDEN_INFO_DETAIL_KEYS.has(key),
    );

    return (
      <div className="grid gap-4 border-t bg-muted/20 p-4 md:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Content
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6">
              {getNotificationContentText(notification.content)}
            </p>
          </div>

          {metadataEntries.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Info details
              </p>
              <dl className="mt-2 grid gap-2 sm:grid-cols-2">
                {metadataEntries.map(([key, value]) => (
                  <div key={key} className="rounded-lg border bg-background px-3 py-2">
                    <dt className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                      {formatInfoLabel(key)}
                    </dt>
                    <dd className="mt-1 break-words text-sm font-medium text-foreground">
                      {formatInfoValue(value)}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>

        <div className="space-y-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Schedule
            </p>
            <p className="mt-2 text-sm">
              {notification.scheduled_at
                ? formatDate(notification.scheduled_at, { showTime: true })
                : 'Send immediately'}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Creator
            </p>
            <p className="mt-2 text-sm">
              {notification.created_by?.full_name ||
                notification.created_by?.username ||
                notification.created_by?.email ||
                'System'}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Target
            </p>
            <div className="mt-2 space-y-1 text-sm text-muted-foreground">
              <p>Audience: {getNotificationScopeLabel(target?.scope ?? notification.scope)}</p>
              {target?.target_roles?.length ? <p>Roles: {target.target_roles.join(', ')}</p> : null}
              {target?.target_user_ids?.length ? (
                <p className="break-all">Users: {target.target_user_ids.join(', ')}</p>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderMobileCard = (notification: Notification) => (
    <div className="overflow-hidden rounded-xl border border-border/70 bg-background shadow-sm">
      <div className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{notification.title}</p>
            <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
              {getNotificationContentText(notification.content)}
            </p>
          </div>
          <DeliveryBadge status={notification.delivery_status} />
        </div>

        <div className="flex flex-wrap gap-2">
          <ScopeBadge scope={notification.scope} />
          <SourceBadge source={notification.source} />
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-lg bg-muted/40 px-3 py-2">
            <p className="uppercase tracking-[0.18em] text-muted-foreground">Type</p>
            <p className="mt-1 font-semibold">{getNotificationTypeLabel(notification.type)}</p>
          </div>
          <div className="rounded-lg bg-muted/40 px-3 py-2">
            <p className="uppercase tracking-[0.18em] text-muted-foreground">Recipients</p>
            <p className="mt-1 font-semibold">{notification._count?.recipients ?? 0}</p>
          </div>
        </div>
      </div>
      <div className="border-t px-4 py-3 text-xs text-muted-foreground">
        {formatDate(notification.created_at, { showTime: true })}
      </div>
    </div>
  );

  return (
    <ListLayOut>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">Notifications</h1>
          <p className="text-sm text-muted-foreground">
            Review all admin and system notifications across the admin panel.
          </p>
        </div>

        <Link href="/notifications/create">
          <Button className="w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" />
            Create notification
          </Button>
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total</CardTitle>
            <BellRing className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalItems}</div>
            <p className="text-xs text-muted-foreground">All notifications</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Sent</CardTitle>
            <Send className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{sentCount}</div>
            <p className="text-xs text-muted-foreground">Visible to recipients</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Scheduled</CardTitle>
            <CalendarClock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{scheduledCount}</div>
            <p className="text-xs text-muted-foreground">Waiting to be published</p>
          </CardContent>
        </Card>
      </div>

      <DataTableCard
        data={notifications}
        columns={columns}
        isLoading={isLoading}
        isFetching={isFetching}
        renderSubRow={renderSubRow}
        getRowId={(notification) => notification.id}
        renderMobileCard={renderMobileCard}
        emptyMessage="No notifications found."
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search by title or content..."
        currentPage={currentPage}
        pageSize={pageSize}
        totalItems={totalItems}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
        sortSelect={
          <div className="flex min-w-0 flex-col gap-2 sm:flex-row">
            <Select
              value={(filters.delivery_status as string | undefined) ?? 'ALL'}
              onValueChange={(value) =>
                setFilters((prev) => ({
                  ...prev,
                  delivery_status: value === 'ALL' ? undefined : value,
                }))
              }
            >
              <TableFilterSelect className="w-full sm:w-[160px]">
                <SelectValue placeholder="Status" />
              </TableFilterSelect>
              <SelectContent>
                <SelectItem value="ALL">All statuses</SelectItem>
                <SelectItem value="SENT">Sent</SelectItem>
                <SelectItem value="SCHEDULED">Scheduled</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={(filters.scope as string | undefined) ?? 'ALL_SCOPE'}
              onValueChange={(value) =>
                setFilters((prev) => ({
                  ...prev,
                  scope: value === 'ALL_SCOPE' ? undefined : value,
                }))
              }
            >
              <TableFilterSelect className="w-full sm:w-[160px]">
                <SelectValue placeholder="Audience" />
              </TableFilterSelect>
              <SelectContent>
                <SelectItem value="ALL_SCOPE">All audiences</SelectItem>
                <SelectItem value="ALL">All users</SelectItem>
                <SelectItem value="ROLE">By role</SelectItem>
                <SelectItem value="USER">Specific users</SelectItem>
              </SelectContent>
            </Select>
          </div>
        }
      />
    </ListLayOut>
  );
}
