'use client';
import { TableFilterSelect } from '@/app/components/data-table/table-filters';
import { DesktopTableActions } from '@/app/components/data-table/DesktopTableActions';

import type { Column } from '@/app/components/data-table/data-table';
import { DataTableCard } from '@/app/components/data-table/data-table-card';
import ListLayOut from '@/app/components/layout/list';
import { useAuth } from '@/app/features/auth/hooks/use-auth';
import type {
  ReviewReport,
  ReviewReportReason,
  ReviewReportStatus,
} from '@/app/features/review-reports/api/review-report.api';
import {
  useRejectReviewReport,
  useResolveReviewReport,
  useReviewReports,
} from '@/app/features/review-reports/hooks/use-review-reports';
import { useRemoveReviewFromStorefront } from '@/app/features/reviews/hooks/use-reviews';
import { useDebounce } from '@/app/hooks/use-debounce';
import { useTableControls } from '@/app/hooks/use-table-controls';
import { formatDate, useToast } from '@repo/shared';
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
  CheckCircle2,
  Eye,
  EyeOff,
  Flag,
  Maximize2,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';

const reasonOptions: ReviewReportReason[] = ['SPAM', 'OFFENSIVE', 'FAKE', 'IRRELEVANT', 'OTHER'];

function StatusBadge({ status }: { status: ReviewReportStatus }) {
  const variant =
    status === 'PENDING' ? 'warning' : status === 'RESOLVED' ? 'success' : 'secondary';
  return <Badge variant={variant}>{status}</Badge>;
}

function ReasonBadge({ reason }: { reason: ReviewReportReason }) {
  return (
    <Badge variant="outline" className="w-fit">
      {reason}
    </Badge>
  );
}

function ReviewVisibilityBadge({ visible }: { visible?: boolean }) {
  if (visible === undefined) {
    return null;
  }

  return (
    <Badge
      variant="outline"
      className={cn(
        'w-fit gap-1',
        visible
          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
          : 'border-amber-200 bg-amber-50 text-amber-700',
      )}
    >
      {visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
      Review {visible ? 'Visible' : 'Hidden'}
    </Badge>
  );
}

export function ReviewReportListView() {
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
    setSortDirect,
    resetAll,
  } = useTableControls({
    initialSort: { field: 'created_at', order: 'desc' },
    initialFilters: { status: 'PENDING' },
  });
  const debouncedSearch = useDebounce(searchQuery, 400);
  const toast = useToast();
  const { user } = useAuth();
  const canDeleteReview = user?.role === 'ADMIN';

  const { data, isLoading, isFetching } = useReviewReports({
    page: currentPage,
    limit: pageSize,
    q: debouncedSearch || undefined,
    status: (filters.status as ReviewReportStatus | undefined) || undefined,
    reason: (filters.reason as ReviewReportReason | undefined) || undefined,
    sort_by: (sortField as 'created_at' | 'updated_at' | 'status' | null) ?? 'created_at',
    sort: sortOrder ?? 'desc',
  });
  const resolveReport = useResolveReviewReport();
  const rejectReport = useRejectReviewReport();
  const removeReviewFromStorefront = useRemoveReviewFromStorefront();

  const reports = useMemo(() => data?.data?.items ?? [], [data?.data?.items]);
  const totalItems = data?.data?.meta?.total ?? 0;
  const totalPages = data?.data?.meta?.last_page ?? 1;
  const pendingCount = reports.filter((report) => report.status === 'PENDING').length;
  const resolvedCount = reports.filter((report) => report.status === 'RESOLVED').length;
  const rejectedCount = reports.filter((report) => report.status === 'REJECTED').length;
  const isMutating =
    resolveReport.isPending || rejectReport.isPending || removeReviewFromStorefront.isPending;

  const resolve = (report: ReviewReport) => {
    resolveReport.mutate(
      { id: report.id, payload: { resolution_note: 'Handled from admin review reports.' } },
      {
        onSuccess: () => toast.success('Report resolved'),
        onError: (error) => toast.error(error.message || 'Failed to resolve report'),
      },
    );
  };

  const reject = (report: ReviewReport) => {
    rejectReport.mutate(
      { id: report.id, payload: { resolution_note: 'Rejected from admin review reports.' } },
      {
        onSuccess: () => toast.success('Report rejected'),
        onError: (error) => toast.error(error.message || 'Failed to reject report'),
      },
    );
  };

  const removeAndResolve = async (report: ReviewReport) => {
    if (!report.review_id) return;

    try {
      await removeReviewFromStorefront.mutateAsync(report.review_id);

      if (report.status === 'PENDING') {
        await resolveReport.mutateAsync({
          id: report.id,
          payload: { resolution_note: 'Review hidden from storefront after moderation.' },
        });
        toast.success('Review hidden and report resolved');
        return;
      }

      toast.success('Review hidden from storefront');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to hide review';
      toast.error(message);
    }
  };

  const renderActions = (report: ReviewReport) => {
    if (report.status !== 'PENDING') {
      return <span className="text-xs text-muted-foreground">No actions</span>;
    }

    return (
      <div className="flex items-center justify-end gap-1">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 w-8 rounded-full p-0 text-emerald-600 hover:bg-emerald-50"
          disabled={isMutating}
          onClick={(event) => {
            event.stopPropagation();
            resolve(report);
          }}
          title="Resolve report"
        >
          <CheckCircle2 className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 w-8 rounded-full p-0 text-muted-foreground hover:bg-muted"
          disabled={isMutating}
          onClick={(event) => {
            event.stopPropagation();
            reject(report);
          }}
          title="Reject report"
        >
          <XCircle className="h-4 w-4" />
        </Button>

        {canDeleteReview && report.review?.is_approved ? (
          <ConfirmDialog
            title="Hide and resolve report"
            description="Hide the review from storefront, keep its audit record, and mark the report as resolved."
            confirmText="Hide & Resolve"
            trigger={
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 w-8 rounded-full p-0 text-destructive hover:bg-destructive/10"
                disabled={isMutating}
                title="Hide and resolve report"
              >
                <EyeOff className="h-4 w-4" />
              </Button>
            }
            onConfirm={() => {
              void removeAndResolve(report);
            }}
          />
        ) : null}
      </div>
    );
  };

  const columns: Column<ReviewReport>[] = [
    {
      header: 'Report',
      accessorKey: 'reason',
      cell: (report) => (
        <div className="max-w-96 space-y-1">
          <ReasonBadge reason={report.reason} />
          <p className="line-clamp-2 text-sm font-normal">
            {report.description || 'No description'}
          </p>
        </div>
      ),
    },
    {
      header: 'Review',
      accessorKey: 'review',
      cell: (report) => (
        <div className="max-w-72 space-y-1">
          <p className="truncate text-sm font-medium text-foreground">
            {report.review?.title || 'Untitled review'}
          </p>
          <p className="line-clamp-1 text-xs text-foreground/70">
            {report.review?.content || 'N/A'}
          </p>
        </div>
      ),
    },
    {
      header: 'Product',
      accessorKey: 'product',
      cell: (report) =>
        report.review?.product?.slug ? (
          <Link
            href={`/products/details/${report.review.product.slug}`}
            className="block max-w-56 truncate text-sm font-medium text-foreground hover:underline"
          >
            {report.review.product.name}
          </Link>
        ) : (
          <span className="text-sm text-foreground/70">N/A</span>
        ),
    },
    {
      header: 'Reporter',
      accessorKey: 'reporter',
      cell: (report) => (
        <div className="max-w-52 space-y-1">
          <p className="truncate text-sm font-medium text-foreground">
            {report.reporter?.full_name || report.reporter?.username || 'N/A'}
          </p>
          <p className="truncate text-xs text-foreground/70">{report.reporter?.email || 'N/A'}</p>
        </div>
      ),
    },
    {
      header: 'Created',
      accessorKey: 'created_at',
      cell: (report) => (
        <div className="space-y-1 text-xs">
          <p className="font-normal">{formatDate(report.created_at, { showTime: false })}</p>
          <p className="text-xs text-foreground/70">
            {formatDate(report.created_at, { showTime: true }).split(' ')[1]}
          </p>
        </div>
      ),
    },
    {
      header: 'Review status',
      accessorKey: 'review_status',
      cell: (report) => <ReviewVisibilityBadge visible={report.review?.is_approved} />,
    },
    {
      header: 'Status',
      accessorKey: 'status',
      cell: (report) => <StatusBadge status={report.status} />,
    },
    {
      header: 'Actions',
      className: 'text-right',
      cell: (report) =>
        report.status !== 'PENDING' ? (
          <span className="text-xs text-foreground/70">No actions</span>
        ) : (
          <DesktopTableActions
            label="Report actions"
            actions={[
              {
                label: 'Resolve report',
                icon: <CheckCircle2 className="size-4" />,
                disabled: isMutating,
                onSelect: () => resolve(report),
              },
              {
                label: 'Reject report',
                icon: <XCircle className="size-4" />,
                disabled: isMutating,
                onSelect: () => reject(report),
              },
              ...(canDeleteReview && report.review?.is_approved
                ? [
                    {
                      label: 'Hide and resolve report',
                      icon: <EyeOff className="size-4" />,
                      disabled: isMutating,
                      destructive: true,
                      onSelect: () => void removeAndResolve(report),
                      confirm: {
                        title: 'Hide and resolve report',
                        description:
                          'Hide the review from storefront, keep its audit record, and mark the report as resolved.',
                        confirmText: 'Hide & Resolve',
                      },
                    },
                  ]
                : []),
            ]}
          />
        ),
    },
  ];

  const renderSubRow = (report: ReviewReport) => (
    <div className="grid gap-4 border-t bg-muted/20 p-4 lg:grid-cols-[1.2fr_0.8fr]">
      <div className="space-y-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Review author
          </p>
          <p className="mt-2 text-sm font-semibold">{report.review?.customer?.username || 'N/A'}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {report.review?.customer?.email || 'N/A'}
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Report description
          </p>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6">
            {report.description || 'N/A'}
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Review content
          </p>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6">
            {report.review?.content || 'N/A'}
          </p>
        </div>
      </div>
      <div className="grid self-start gap-3 sm:grid-cols-2 lg:grid-cols-1">
        <div className="rounded-md border bg-background px-3 py-2">
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            Resolution
          </p>
          <p className="mt-1 text-sm font-semibold">
            {report.resolution_note || 'Not resolved yet'}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {report.resolved_at ? formatDate(report.resolved_at, { showTime: true }) : 'Pending'}
          </p>
        </div>
      </div>
    </div>
  );

  const renderMobileCard = (report: ReviewReport) => (
    <div className="overflow-hidden rounded-xl border border-border/70 bg-background shadow-sm">
      <div className="border-b bg-muted/20 px-4 py-3">
        <div className="flex items-start justify-between gap-4 text-xs">
          <div className="flex min-w-0 flex-col items-start gap-1">
            <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
              Status
            </p>
            <StatusBadge status={report.status} />
          </div>
          <div className="flex min-w-0 flex-col items-end gap-1 text-right">
            <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
              Reason
            </p>
            <ReasonBadge reason={report.reason} />
          </div>
        </div>
      </div>

      <div className="space-y-3 p-4">
        <div className="rounded-lg border bg-background px-3 py-3">
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Report
          </p>
          <p className="mt-2 line-clamp-2 text-sm font-semibold leading-5">
            {report.description || 'No description'}
          </p>
        </div>

        <div className="rounded-lg border bg-muted/30 px-3 py-3 text-xs">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="uppercase tracking-[0.18em] text-muted-foreground">Review</p>
              <p className="mt-1 truncate text-sm font-semibold">
                {report.review?.title || 'Untitled review'}
              </p>
            </div>
            <ReviewVisibilityBadge visible={report.review?.is_approved} />
          </div>
          <p className="mt-2 line-clamp-3 leading-5 text-muted-foreground">
            {report.review?.content || 'N/A'}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-lg border border-dashed bg-muted/20 px-3 py-2">
          <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Actions
          </span>
          {renderActions(report)}
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 border-t px-4 py-3">
        <p className="truncate text-xs text-muted-foreground">
          {formatDate(report.created_at, { showTime: true })}
        </p>
        <Dialog>
          <DialogTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 w-8 rounded-full p-0 text-muted-foreground hover:bg-primary/10 hover:text-primary"
              title="Open report detail"
            >
              <Maximize2 className="h-4 w-4" />
              <span className="sr-only">Open report detail</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="flex h-dvh max-h-dvh w-screen max-w-none flex-col overflow-hidden rounded-none p-0 sm:h-auto sm:max-h-[90vh] sm:w-[calc(100vw-2rem)] sm:max-w-2xl sm:rounded-lg">
            <DialogHeader className="shrink-0 border-b bg-muted/20 px-5 pb-4 pt-6 pr-11 text-left">
              <DialogTitle className="line-clamp-2 text-base font-semibold leading-6">
                Report detail
              </DialogTitle>
              <DialogDescription className="line-clamp-2">
                {report.reporter?.full_name || report.reporter?.username || 'Reporter'} reported{' '}
                {report.review?.title || 'this review'}
              </DialogDescription>
            </DialogHeader>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
              <div className="rounded-lg border bg-background px-3 py-3 shadow-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={report.status} />
                  <ReasonBadge reason={report.reason} />
                  <ReviewVisibilityBadge visible={report.review?.is_approved} />
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  Reported {formatDate(report.created_at, { showTime: true })}
                </p>
              </div>

              <div className="rounded-lg border bg-background px-3 py-3 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  Report description
                </p>
                <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6">
                  {report.description || 'No description'}
                </p>
              </div>

              <div className="rounded-lg border bg-background px-3 py-3 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  Review title
                </p>
                <p className="mt-2 text-sm font-semibold">
                  {report.review?.title || 'Untitled review'}
                </p>
              </div>

              <div className="rounded-lg border bg-background px-3 py-3 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  Review content
                </p>
                <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6">
                  {report.review?.content || 'N/A'}
                </p>
              </div>

              <div className="grid gap-2 text-xs sm:grid-cols-2">
                <div className="rounded-lg border bg-muted/30 px-3 py-3">
                  <p className="uppercase tracking-[0.18em] text-muted-foreground">Reporter</p>
                  <p className="mt-1 font-semibold">
                    {report.reporter?.full_name || report.reporter?.username || 'N/A'}
                  </p>
                  <p className="mt-1 text-muted-foreground">{report.reporter?.email || 'N/A'}</p>
                </div>
                <div className="rounded-lg border bg-muted/30 px-3 py-3">
                  <p className="uppercase tracking-[0.18em] text-muted-foreground">Review author</p>
                  <p className="mt-1 font-semibold">{report.review?.customer?.username || 'N/A'}</p>
                  <p className="mt-1 text-muted-foreground">
                    {report.review?.customer?.email || 'N/A'}
                  </p>
                </div>
                <div className="rounded-lg border bg-muted/30 px-3 py-3 sm:col-span-2">
                  <p className="uppercase tracking-[0.18em] text-muted-foreground">Product</p>
                  <p className="mt-1 font-semibold">{report.review?.product?.name || 'N/A'}</p>
                  {report.review?.product?.slug ? (
                    <Link
                      href={`/products/details/${report.review.product.slug}`}
                      className="mt-1 block text-primary hover:underline"
                    >
                      Open product
                    </Link>
                  ) : null}
                </div>
                <div className="rounded-lg border bg-muted/30 px-3 py-3 sm:col-span-2">
                  <p className="uppercase tracking-[0.18em] text-muted-foreground">Resolution</p>
                  <p className="mt-1 font-semibold">
                    {report.resolution_note || 'Not resolved yet'}
                  </p>
                  <p className="mt-1 text-muted-foreground">
                    {report.resolved_at
                      ? formatDate(report.resolved_at, { showTime: true })
                      : 'Pending'}
                  </p>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );

  return (
    <ListLayOut>
      <div className="flex min-w-0 flex-col gap-4 sm:gap-6">
        <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Review Reports</h1>
            <p className="mt-1 text-sm font-medium text-muted-foreground">
              Review user-submitted reports and moderation decisions.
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
              <ShieldAlert className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{pendingCount}</div>
              <p className="text-xs text-muted-foreground">On current page</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Resolved</CardTitle>
              <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{resolvedCount}</div>
              <p className="text-xs text-muted-foreground">On current page</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Rejected</CardTitle>
              <Flag className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{rejectedCount}</div>
              <p className="text-xs text-muted-foreground">Total matching {totalItems}</p>
            </CardContent>
          </Card>
        </div>

        <DataTableCard
          data={reports}
          columns={columns}
          isLoading={isLoading}
          isFetching={isFetching}
          renderSubRow={renderSubRow}
          getRowId={(report) => report.id}
          renderMobileCard={renderMobileCard}
          emptyMessage="No review reports found."
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder="Search reports, reviews, products, users..."
          currentPage={currentPage}
          pageSize={pageSize}
          totalItems={totalItems}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
          sortSelect={
            <div className="flex min-w-0 flex-col gap-2 sm:flex-row">
              <Select
                value={(filters.status as string | undefined) ?? 'ALL_STATUS'}
                onValueChange={(value) =>
                  setFilters((prev) => ({
                    ...prev,
                    status: value === 'ALL_STATUS' ? undefined : value,
                  }))
                }
              >
                <TableFilterSelect className="w-full sm:w-[150px]">
                  <SelectValue placeholder="Status" />
                </TableFilterSelect>
                <SelectContent>
                  <SelectItem value="ALL_STATUS">All status</SelectItem>
                  <SelectItem value="PENDING">Pending</SelectItem>
                  <SelectItem value="RESOLVED">Resolved</SelectItem>
                  <SelectItem value="REJECTED">Rejected</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={(filters.reason as string | undefined) ?? 'ALL_REASONS'}
                onValueChange={(value) =>
                  setFilters((prev) => ({
                    ...prev,
                    reason: value === 'ALL_REASONS' ? undefined : value,
                  }))
                }
              >
                <TableFilterSelect className="w-full sm:w-[160px]">
                  <SelectValue placeholder="Reason" />
                </TableFilterSelect>
                <SelectContent>
                  <SelectItem value="ALL_REASONS">All reasons</SelectItem>
                  {reasonOptions.map((reason) => (
                    <SelectItem key={reason} value={reason}>
                      {reason}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={`${sortField ?? 'created_at'}:${sortOrder ?? 'desc'}`}
                onValueChange={(value) => {
                  const [field, order] = value.split(':') as [string, 'asc' | 'desc'];
                  setSortDirect(field, order);
                }}
              >
                <TableFilterSelect className="w-full sm:w-[170px]">
                  <SelectValue placeholder="Sort" />
                </TableFilterSelect>
                <SelectContent>
                  <SelectItem value="created_at:desc">Newest</SelectItem>
                  <SelectItem value="created_at:asc">Oldest</SelectItem>
                  <SelectItem value="updated_at:desc">Recently updated</SelectItem>
                  <SelectItem value="status:asc">Status A-Z</SelectItem>
                </SelectContent>
              </Select>
            </div>
          }
        />
      </div>
    </ListLayOut>
  );
}
