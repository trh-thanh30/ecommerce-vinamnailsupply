'use client';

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
import { formatDate, useToast } from '@repo/shared';
import { Badge } from '@repo/ui/badge';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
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

function StatusBadge({ status }: { status: WholesaleApplicationStatus }) {
  const className =
    status === 'PENDING'
      ? 'border-amber-200 bg-amber-50 text-amber-700'
      : status === 'APPROVED'
        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
        : 'border-zinc-200 bg-zinc-50 text-zinc-700';

  return (
    <Badge variant="outline" className={cn('w-fit', className)}>
      {status}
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

  const renderActions = (application: WholesaleApplication) => {
    if (application.status !== 'PENDING') {
      return <span className="text-xs text-muted-foreground">Reviewed</span>;
    }

    if (!canReview) {
      return <span className="text-xs text-muted-foreground">Admin only</span>;
    }

    return (
      <div className="flex items-center justify-end gap-1">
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
              variant="ghost"
              size="sm"
              className="h-8 w-8 rounded-full p-0 text-emerald-600 hover:bg-emerald-50"
              disabled={isMutating}
              title="Approve application"
            >
              <CheckCircle2 className="h-4 w-4" />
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
              variant="ghost"
              size="sm"
              className="h-8 w-8 rounded-full p-0 text-muted-foreground hover:bg-muted"
              disabled={isMutating}
              title="Reject application"
            >
              <XCircle className="h-4 w-4" />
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
          className="h-8 w-8 rounded-full p-0 text-muted-foreground hover:bg-primary/10 hover:text-primary"
          title="Open application detail"
        >
          <Maximize2 className="h-4 w-4" />
          <span className="sr-only">Open application detail</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="flex h-dvh max-h-dvh w-screen max-w-none flex-col overflow-hidden rounded-none p-0 sm:h-auto sm:max-h-[90vh] sm:w-[calc(100vw-2rem)] sm:max-w-2xl sm:rounded-lg">
        <DialogHeader className="shrink-0 border-b bg-muted/20 px-5 pb-4 pt-6 pr-11 text-left">
          <DialogTitle className="line-clamp-2 text-base font-semibold leading-6">
            {application.business_name}
          </DialogTitle>
          <DialogDescription className="line-clamp-2">
            {application.full_name} - {application.status}
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <div className="rounded-lg border bg-background px-3 py-3 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <StatusBadge status={application.status} />
              <p className="text-xs text-muted-foreground">
                Created {formatDate(application.created_at, { showTime: true })}
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border bg-background px-3 py-3 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Customer
              </p>
              {application.customer ? (
                <div className="mt-2 space-y-2">
                  <p className="text-sm font-semibold">{application.customer.username}</p>
                  <Badge variant="outline" className="w-fit">
                    {application.customer.customer_tier}
                  </Badge>
                  <span
                    className={cn(
                      'inline-flex w-fit items-center rounded-full px-2.5 py-1 text-[11px] font-semibold',
                      application.customer.user?.is_verified
                        ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                        : 'bg-muted text-muted-foreground',
                    )}
                  >
                    {application.customer.user?.is_verified ? 'Verified' : 'Unverified'}
                  </span>
                </div>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">Guest submission</p>
              )}
            </div>

            <div className="rounded-lg border bg-background px-3 py-3 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Contact
              </p>
              <div className="mt-2 space-y-1 text-sm">
                <p className="font-medium">{application.email}</p>
                <p className="text-muted-foreground">{application.phone}</p>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border bg-background px-3 py-3 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Location
              </p>
              <div className="mt-2 space-y-1 text-sm">
                <p className="font-medium">{application.postcode}</p>
                <p className="text-muted-foreground">{application.address}</p>
              </div>
            </div>
            <div className="rounded-lg border bg-background px-3 py-3 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Business
              </p>
              <p className="mt-2 text-sm font-medium">{application.business_name}</p>
            </div>
          </div>

          <div className="rounded-lg border bg-background px-3 py-3 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Message
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6">
              {application.message || 'No message'}
            </p>
          </div>

          <div className="rounded-lg border bg-background px-3 py-3 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Admin note
            </p>
            <p className="mt-2 text-sm font-semibold">{application.admin_note || 'Not reviewed'}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {application.reviewed_at
                ? formatDate(application.reviewed_at, { showTime: true })
                : 'Pending'}
            </p>
          </div>
        </div>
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
          <p className="truncate text-sm font-semibold">{application.business_name}</p>
          <p className="truncate text-xs text-muted-foreground">{application.message || 'N/A'}</p>
        </div>
      ),
    },
    {
      header: 'Contact',
      accessorKey: 'full_name',
      cell: (application) => (
        <div className="max-w-56 space-y-1">
          <p className="truncate text-sm font-semibold">{application.full_name}</p>
          <p className="truncate text-xs text-muted-foreground">{application.email}</p>
          <p className="truncate text-xs text-muted-foreground">{application.postcode}</p>
          <p className="truncate text-xs text-muted-foreground">{application.address}</p>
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
          <p className="text-sm font-semibold">{application.customer.username}</p>
        ) : (
          <span className="text-sm text-muted-foreground">Guest submission</span>
        ),
    },
    {
      header: 'Email Verified',
      accessorKey: 'customer.user.is_verified',
      cell: (application) =>
        application.customer ? (
          <span
            className={cn(
              'inline-flex w-fit items-center rounded-full px-2.5 py-1 text-[11px] font-semibold',
              application.customer.user?.is_verified
                ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                : 'bg-muted text-muted-foreground',
            )}
          >
            {application.customer.user?.is_verified ? 'Verified' : 'Unverified'}
          </span>
        ) : (
          <span className="text-sm text-muted-foreground">Guest submission</span>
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
          <span className="text-sm text-muted-foreground">Guest submission</span>
        ),
    },
    {
      header: 'Created',
      accessorKey: 'created_at',
      sortable: true,
      cell: (application) => (
        <div className="space-y-1 text-sm">
          <p className="font-medium">{formatDate(application.created_at, { showTime: false })}</p>
          <p className="text-xs text-muted-foreground">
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
      cell: (application) => <div className="flex justify-end">{renderActions(application)}</div>,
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
    <div className="overflow-hidden rounded-xl border border-border/70 bg-background shadow-sm">
      <div className="flex items-start justify-between gap-3 border-b bg-muted/20 px-4 py-3">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-dashed border-primary-200 bg-primary-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-primary-600">
              Salon Request
            </span>
          </div>
          <p className="truncate text-sm font-semibold">{application.business_name}</p>
          <p className="truncate text-xs text-muted-foreground">{application.full_name}</p>
        </div>
        <StatusBadge status={application.status} />
      </div>

      <div className="space-y-3 p-4">
        <div className="rounded-lg border border-border/70 bg-muted/10 p-3">
          <p className="line-clamp-2 text-sm leading-6 text-foreground">
            {application.message || 'No message'}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-lg border border-dashed bg-muted/20 px-3 py-2">
          <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Actions
          </span>
          {renderActions(application)}
        </div>

        <div className="flex items-center justify-between gap-2 border-t pt-3">
          <p className="truncate rounded-full border border-border/70 bg-muted/20 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
            {formatDate(application.created_at, { showTime: true })}
          </p>
          {renderWholesaleDetailDialog(application)}
        </div>
      </div>
    </div>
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
              <SelectTrigger className="w-full sm:w-[170px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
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
