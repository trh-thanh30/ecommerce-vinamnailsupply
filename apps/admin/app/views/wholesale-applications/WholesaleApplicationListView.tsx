'use client';
import { TableFilterSelect } from '@/app/components/data-table/table-filters';
import { DesktopTableActions } from '@/app/components/data-table/DesktopTableActions';

import type { Column } from '@/app/components/data-table/data-table';
import { DataTableCard } from '@/app/components/data-table/data-table-card';
import ListLayOut from '@/app/components/layout/list';
import { useAuth } from '@/app/features/auth/hooks/use-auth';
import type {
  WholesaleApplication,
  WholesaleApplicationStatus,
} from '@/app/features/wholesale-applications/api/wholesale-application.api';
import {
  useApproveWholesaleApplication,
  useRejectWholesaleApplication,
  useWholesaleApplications,
} from '@/app/features/wholesale-applications/hooks/use-wholesale-applications';
import { useDebounce } from '@/app/hooks/use-debounce';
import { useTableControls } from '@/app/hooks/use-table-controls';
import { formatDate, STORE_TIME_ZONE, useToast } from '@repo/shared';
import { Badge } from '@/app/components/Badge';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@repo/ui/dialog';
import { cn } from '@repo/ui/lib/utils';
import { Select, SelectContent, SelectItem, SelectValue } from '@repo/ui/select';
import {
  Building2,
  CheckCircle2,
  Maximize2,
  RefreshCw,
  ShieldCheck,
  Store,
  XCircle,
} from 'lucide-react';
import { useMemo } from 'react';

const wholesaleCreatedDateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: STORE_TIME_ZONE,
});

const wholesaleStatusStyles: Record<WholesaleApplicationStatus, { label: string }> = {
  PENDING: { label: 'Pending' },
  APPROVED: { label: 'Approved' },
  REJECTED: { label: 'Rejected' },
};

function StatusBadge({ status }: { status: WholesaleApplicationStatus }) {
  return (
    <Badge
      variant={status === 'PENDING' ? 'warning' : status === 'APPROVED' ? 'success' : 'error'}
      className="w-fit"
    >
      {wholesaleStatusStyles[status].label}
    </Badge>
  );
}

export function WholesaleApplicationListView() {
  const {
    currentPage,
    pageSize,
    searchQuery,
    sortField,
    sortOrder,
    filters,
    setCurrentPage,
    setPageSize,
    setSearchQuery,
    setFilters,
    resetAll,
  } = useTableControls({
    initialSort: { field: 'created_at', order: 'desc' },
  });
  const debouncedSearch = useDebounce(searchQuery, 400);
  const toast = useToast();
  const { user } = useAuth();
  const canReview = user?.role === 'ADMIN';

  const { data, isLoading, isFetching } = useWholesaleApplications({
    page: currentPage,
    limit: pageSize,
    q: debouncedSearch || undefined,
    status: (filters.status as WholesaleApplicationStatus | undefined) || undefined,
    sort_by:
      (sortField as 'created_at' | 'updated_at' | 'status' | 'business_name' | 'email' | null) ??
      'created_at',
    sort: sortOrder ?? 'desc',
  });
  const approveApplication = useApproveWholesaleApplication();
  const rejectApplication = useRejectWholesaleApplication();

  const applications = useMemo(() => data?.data?.items ?? [], [data?.data?.items]);
  const totalItems = data?.data?.meta?.total ?? 0;
  const totalPages = data?.data?.meta?.last_page ?? 1;
  const pendingCount = applications.filter((item) => item.status === 'PENDING').length;
  const approvedCount = applications.filter((item) => item.status === 'APPROVED').length;
  const rejectedCount = applications.filter((item) => item.status === 'REJECTED').length;
  const isMutating = approveApplication.isPending || rejectApplication.isPending;

  const approve = (application: WholesaleApplication) => {
    approveApplication.mutate(
      {
        id: application.id,
        payload: { admin_note: 'Approved from wholesale applications dashboard.' },
      },
      {
        onSuccess: () => toast.success('Wholesale application approved'),
        onError: (error) => toast.error(error.message || 'Failed to approve application'),
      },
    );
  };

  const reject = (application: WholesaleApplication) => {
    rejectApplication.mutate(
      {
        id: application.id,
        payload: { admin_note: 'Rejected from wholesale applications dashboard.' },
      },
      {
        onSuccess: () => toast.success('Wholesale application rejected'),
        onError: (error) => toast.error(error.message || 'Failed to reject application'),
      },
    );
  };

  const renderActions = (application: WholesaleApplication, showLabels = false) => {
    if (application.status !== 'PENDING') {
      return <span className="text-xs text-muted-foreground">Reviewed</span>;
    }

    if (!canReview) {
      return <span className="text-xs text-muted-foreground">Admin only</span>;
    }

    return (
      <div
        className={cn(
          'flex items-center justify-end gap-1',
          showLabels && 'w-full gap-2 sm:w-auto',
        )}
      >
        <ConfirmDialog
          title="Approve wholesale application"
          description={
            application.customer_id
              ? 'Approve this request and upgrade the linked customer to wholesale pricing.'
              : 'Approve this request. No linked customer account was found, so only the application status will change.'
          }
          confirmText="Approve"
          trigger={
            <Button
              type="button"
              variant={showLabels ? 'outline' : 'ghost'}
              size="sm"
              className={
                showLabels
                  ? 'h-10 flex-1 gap-2 sm:flex-none'
                  : 'h-8 w-8 rounded-full p-0 text-emerald-600 hover:bg-emerald-50'
              }
              disabled={isMutating}
              title="Approve application"
            >
              <CheckCircle2 className="h-4 w-4" />
              {showLabels && 'Approve'}
            </Button>
          }
          onConfirm={() => approve(application)}
        />
        <ConfirmDialog
          title="Reject wholesale application"
          description="Reject this request and keep the customer tier unchanged."
          confirmText="Reject"
          trigger={
            <Button
              type="button"
              variant={showLabels ? 'outline' : 'ghost'}
              size="sm"
              className={
                showLabels
                  ? 'h-10 flex-1 gap-2 sm:flex-none'
                  : 'h-8 w-8 rounded-full p-0 text-muted-foreground hover:bg-muted'
              }
              disabled={isMutating}
              title="Reject application"
            >
              <XCircle className="h-4 w-4" />
              {showLabels && 'Reject'}
            </Button>
          }
          onConfirm={() => reject(application)}
        />
      </div>
    );
  };

  const renderWholesaleDetailDialog = (application: WholesaleApplication) => (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-10 w-10 shrink-0 p-0 text-muted-foreground hover:bg-primary/10 hover:text-primary md:h-8 md:w-8 md:rounded-full"
          title="Open application detail"
        >
          <Maximize2 className="h-4 w-4" />
          <span className="sr-only">Open application detail</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="flex h-dvh max-h-dvh w-screen max-w-none flex-col gap-0 overflow-hidden rounded-none p-0 sm:h-auto sm:max-h-[90vh] sm:w-[calc(100vw-2rem)] sm:max-w-2xl sm:rounded-lg">
        <DialogHeader className="shrink-0 border-b p-4 pr-12 text-left [overflow-wrap:anywhere]">
          <DialogTitle className="text-base font-semibold leading-6">
            {application.business_name}
          </DialogTitle>
          <DialogDescription>{application.full_name}</DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4 [overflow-wrap:anywhere]">
          <div className="border-b pb-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-sm font-medium">
                <StatusBadge status={application.status} />
              </span>
              <time dateTime={application.created_at} className="text-xs text-muted-foreground">
                Created {wholesaleCreatedDateFormatter.format(new Date(application.created_at))}
              </time>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <section className="min-w-0">
              <h3 className="text-xs text-muted-foreground">Customer</h3>
              {application.customer ? (
                <div className="mt-2 space-y-2">
                  <p className="text-sm font-semibold">{application.customer.username}</p>
                  <p className="text-xs">Tier: {application.customer.customer_tier}</p>
                  <p className="flex items-center gap-2 text-xs">
                    <Badge
                      variant={application.customer.user?.is_verified ? 'success' : 'secondary'}
                    >
                      {application.customer.user?.is_verified
                        ? 'Email verified'
                        : 'Email unverified'}
                    </Badge>
                  </p>
                </div>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">Guest submission</p>
              )}
            </section>

            <section className="min-w-0">
              <h3 className="text-xs text-muted-foreground">Contact</h3>
              <div className="mt-2 space-y-1 text-sm">
                <p className="font-medium">{application.email}</p>
                <p className="text-muted-foreground">{application.phone}</p>
              </div>
            </section>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <section className="min-w-0">
              <h3 className="text-xs text-muted-foreground">Location</h3>
              <div className="mt-2 space-y-1 text-sm">
                <p className="font-medium">{application.postcode}</p>
                <p className="text-muted-foreground">{application.address}</p>
              </div>
            </section>
            <section className="min-w-0">
              <h3 className="text-xs text-muted-foreground">Business</h3>
              <p className="mt-2 text-sm font-medium">{application.business_name}</p>
            </section>
          </div>

          <section className="border-t pt-4">
            <h3 className="text-xs text-muted-foreground">Message</h3>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6">
              {application.message || 'No message'}
            </p>
          </section>

          <section className="border-t pt-4">
            <h3 className="text-xs text-muted-foreground">Admin note</h3>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6">
              {application.admin_note || 'Not reviewed'}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {application.reviewed_at
                ? wholesaleCreatedDateFormatter.format(new Date(application.reviewed_at))
                : 'Pending'}
            </p>
          </section>
        </div>
        {application.status === 'PENDING' && (
          <footer className="flex shrink-0 border-t p-4 sm:justify-end">
            {renderActions(application, true)}
          </footer>
        )}
      </DialogContent>
    </Dialog>
  );

  const columns: Column<WholesaleApplication>[] = [
    {
      header: 'Business',
      accessorKey: 'business_name',
      sortable: true,
      cell: (application) => (
        <div className="max-w-72 space-y-1">
          <p className="truncate text-sm font-medium text-foreground">
            {application.business_name}
          </p>
          <p className="truncate text-xs text-foreground/70">{application.message || 'N/A'}</p>
        </div>
      ),
    },
    {
      header: 'Contact',
      accessorKey: 'full_name',
      cell: (application) => (
        <div className="max-w-56 space-y-1">
          <p className="truncate text-sm font-medium text-foreground">{application.full_name}</p>
          <p className="truncate text-xs text-foreground/70">{application.email}</p>
          <p className="truncate text-xs text-foreground/70">{application.postcode}</p>
          <p className="truncate text-xs text-foreground/70">{application.address}</p>
        </div>
      ),
    },
    {
      header: 'Phone',
      accessorKey: 'phone',
      cell: (application) => <span className="text-sm">{application.phone}</span>,
    },
    {
      header: 'Customer',
      accessorKey: 'customer',
      cell: (application) =>
        application.customer ? (
          <p className="text-sm font-medium text-foreground">{application.customer.username}</p>
        ) : (
          <span className="text-sm text-foreground/70">Guest submission</span>
        ),
    },
    {
      header: 'Email Verified',
      accessorKey: 'customer.user.is_verified',
      cell: (application) =>
        application.customer ? (
          <Badge variant={application.customer.user?.is_verified ? 'success' : 'secondary'}>
            {application.customer.user?.is_verified ? 'Verified' : 'Unverified'}
          </Badge>
        ) : (
          <span className="text-sm text-foreground/70">Guest submission</span>
        ),
    },
    {
      header: 'Tier',
      accessorKey: 'customer.customer_tier',
      cell: (application) =>
        application.customer ? (
          <Badge variant="outline" className="w-fit">
            {application.customer.customer_tier}
          </Badge>
        ) : (
          <span className="text-sm text-foreground/70">Guest submission</span>
        ),
    },
    {
      header: 'Created',
      accessorKey: 'created_at',
      sortable: true,
      cell: (application) => (
        <div className="space-y-1 text-xs">
          <p className="font-normal">{formatDate(application.created_at, { showTime: false })}</p>
          <p className="text-xs text-foreground/70">
            {formatDate(application.created_at, { showTime: true }).split(' ')[1]}
          </p>
        </div>
      ),
    },
    {
      header: 'Status',
      accessorKey: 'status',
      sortable: true,
      cell: (application) => <StatusBadge status={application.status} />,
    },
    {
      header: 'Actions',
      className: 'text-right',
      cell: (application) =>
        application.status !== 'PENDING' ? (
          <span className="text-xs text-foreground/70">Reviewed</span>
        ) : !canReview ? (
          <span className="text-xs text-foreground/70">Admin only</span>
        ) : (
          <DesktopTableActions
            label="Wholesale application actions"
            actions={[
              {
                label: 'Approve application',
                icon: <CheckCircle2 className="size-4" />,
                disabled: isMutating,
                onSelect: () => approve(application),
                confirm: {
                  title: 'Approve wholesale application',
                  description: application.customer_id
                    ? 'Approve this request and upgrade the linked customer to wholesale pricing.'
                    : 'Approve this request. No linked customer account was found, so only the application status will change.',
                  confirmText: 'Approve',
                },
              },
              {
                label: 'Reject application',
                icon: <XCircle className="size-4" />,
                disabled: isMutating,
                onSelect: () => reject(application),
                confirm: {
                  title: 'Reject wholesale application',
                  description: 'Reject this request and keep the customer tier unchanged.',
                  confirmText: 'Reject',
                },
              },
            ]}
          />
        ),
    },
  ];

  const renderSubRow = (application: WholesaleApplication) => (
    <div className="grid gap-4 border-t bg-muted/20 p-4 lg:grid-cols-[1.2fr_0.8fr]">
      <div className="space-y-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Message
          </p>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6">
            {application.message || 'No message'}
          </p>
        </div>
        <div className="grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Email</p>
            <p className="mt-1 font-medium">{application.email}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Phone</p>
            <p className="mt-1 font-medium">{application.phone}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Business</p>
            <p className="mt-1 font-medium">{application.business_name}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Postcode</p>
            <p className="mt-1 font-medium">{application.postcode}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Address</p>
            <p className="mt-1 font-medium">{application.address}</p>
          </div>
        </div>
      </div>
      <div className="grid self-start gap-3">
        <div className="rounded-md border bg-background px-3 py-2">
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            Admin note
          </p>
          <p className="mt-1 text-sm font-semibold">{application.admin_note || 'Not reviewed'}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {application.reviewed_at
              ? formatDate(application.reviewed_at, { showTime: true })
              : 'Pending'}
          </p>
        </div>
      </div>
    </div>
  );

  const renderMobileCard = (application: WholesaleApplication) => (
    <article className="min-w-0 overflow-hidden rounded-xl border border-border/70 bg-background">
      <dl className="space-y-3 p-3">
        <div className="min-w-0 space-y-1">
          <dt className="text-xs text-muted-foreground">Business name</dt>
          <dd className="text-sm font-semibold leading-5 text-foreground [overflow-wrap:anywhere]">
            {application.business_name}
          </dd>
        </div>
        <div className="min-w-0 space-y-1">
          <dt className="text-xs text-muted-foreground">Applicant</dt>
          <dd className="text-xs font-medium leading-5 text-foreground [overflow-wrap:anywhere]">
            {application.full_name}
          </dd>
        </div>
        <div className="min-w-0 space-y-1">
          <dt className="text-xs text-muted-foreground">Message</dt>
          <dd className="line-clamp-2 whitespace-pre-wrap text-xs leading-5 text-foreground [overflow-wrap:anywhere]">
            {application.message || 'No message'}
          </dd>
        </div>
        <div className="min-w-0 space-y-1">
          <dt className="text-xs text-muted-foreground">Created</dt>
          <dd className="text-xs font-medium leading-5 text-foreground">
            <time
              dateTime={new Date(application.created_at).toISOString()}
              title={formatDate(application.created_at, { showTime: true })}
            >
              {wholesaleCreatedDateFormatter.format(new Date(application.created_at))}
            </time>
          </dd>
        </div>
      </dl>
      <div className="flex flex-wrap items-center gap-1 border-t border-border/70 px-3 py-2">
        <p className="mr-auto inline-flex items-center gap-1.5 text-xs font-normal text-muted-foreground">
          <StatusBadge status={application.status} />
        </p>
        {application.status === 'PENDING' && renderActions(application)}
        {renderWholesaleDetailDialog(application)}
      </div>
    </article>
  );

  return (
    <ListLayOut>
      <div className="flex min-w-0 flex-col gap-4 sm:gap-6">
        <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Wholesale Applications
            </h1>
            <p className="mt-1 text-sm font-medium text-muted-foreground">
              Review business requests for salon wholesale pricing.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className={cn(
              'h-9 w-full border-dashed font-semibold sm:w-auto',
              isFetching && 'bg-accent',
            )}
            disabled={isFetching}
            onClick={() => resetAll()}
          >
            <RefreshCw className={cn('mr-2 h-4 w-4', isFetching && 'animate-spin')} />
            Reset & Sync
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending</CardTitle>
              <Store className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{pendingCount}</div>
              <p className="text-xs text-muted-foreground">On current page</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Approved</CardTitle>
              <ShieldCheck className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{approvedCount}</div>
              <p className="text-xs text-muted-foreground">On current page</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Rejected</CardTitle>
              <Building2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{rejectedCount}</div>
              <p className="text-xs text-muted-foreground">Total matching {totalItems}</p>
            </CardContent>
          </Card>
        </div>

        <DataTableCard
          data={applications}
          columns={columns}
          isLoading={isLoading}
          isFetching={isFetching}
          renderSubRow={renderSubRow}
          getRowId={(application) => application.id}
          renderMobileCard={renderMobileCard}
          emptyMessage="No wholesale applications found."
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder="Search business, name, email, phone, postcode, address..."
          currentPage={currentPage}
          pageSize={pageSize}
          totalItems={totalItems}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
          sortSelect={
            <Select
              value={(filters.status as string | undefined) ?? 'ALL_STATUS'}
              onValueChange={(value) => {
                setCurrentPage(1);
                setFilters((prev) => ({
                  ...prev,
                  status: value === 'ALL_STATUS' ? undefined : value,
                }));
              }}
            >
              <TableFilterSelect className="w-full sm:w-[170px]">
                <SelectValue placeholder="Status" />
              </TableFilterSelect>
              <SelectContent>
                <SelectItem value="ALL_STATUS">All status</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="APPROVED">Approved</SelectItem>
                <SelectItem value="REJECTED">Rejected</SelectItem>
              </SelectContent>
            </Select>
          }
        />
      </div>
    </ListLayOut>
  );
}
