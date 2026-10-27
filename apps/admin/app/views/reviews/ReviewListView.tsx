'use client';
import { TableFilterSelect } from '@/app/components/data-table/table-filters';
import { DesktopTableActions } from '@/app/components/data-table/DesktopTableActions';

import type { Column } from '@/app/components/data-table/data-table';
import { DataTableCard } from '@/app/components/data-table/data-table-card';
import ListLayOut from '@/app/components/layout/list';
import {
  useAdminReviews,
  useApproveReview,
  useDeleteReview,
  useRemoveReviewFromStorefront,
} from '@/app/features/reviews/hooks/use-reviews';
import { useAuth } from '@/app/features/auth/hooks/use-auth';
import { useDebounce } from '@/app/hooks/use-debounce';
import { useTableControls } from '@/app/hooks/use-table-controls';
import { formatDate, type Review, useToast } from '@repo/shared';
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
  Check,
  CheckCircle2,
  EyeOff,
  Maximize2,
  MessageSquareText,
  RefreshCw,
  ShieldCheck,
  Star,
  Trash2,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useMemo } from 'react';

function ApprovalBadge({ approved }: { approved: boolean }) {
  return (
    <Badge variant={approved ? 'success' : 'warning'}>
      {!approved ? <EyeOff className="mr-1 h-3 w-3" /> : null}
      {approved ? 'Approved' : 'Hidden'}
    </Badge>
  );
}

function RatingStars({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-1 text-primary">
      {Array.from({ length: 5 }).map((_, index) => (
        <Star
          key={index}
          className={cn(
            'h-3.5 w-3.5',
            index < rating ? 'fill-current' : 'text-muted-foreground/35',
          )}
        />
      ))}
      <span className="ml-1 text-xs font-semibold text-foreground">{rating}</span>
    </div>
  );
}

function getReviewImageUrl(review: Review) {
  const asset = review.review_images?.find((image) => image.asset?.url || image.asset?.path)?.asset;

  return asset?.url || asset?.path;
}

export function ReviewListView() {
  const {
    currentPage,
    pageSize,
    sortField,
    sortOrder,
    searchQuery,
    filters,
    setCurrentPage,
    setPageSize,
    setSearchQuery,
    handleSort,
    clearSort,
    setSortDirect,
    setFilters,
    resetAll,
  } = useTableControls({
    initialSort: { field: 'created_at', order: 'desc' },
  });

  const debouncedSearch = useDebounce(searchQuery, 400);

  const { data, isLoading, isFetching } = useAdminReviews({
    page: currentPage,
    limit: pageSize,
    q: debouncedSearch || undefined,
    sort_by: (sortField as 'created_at' | 'updated_at' | 'rating' | null) ?? 'created_at',
    sort: sortOrder ?? 'desc',
    rating: filters.rating ? Number(filters.rating) : undefined,
    is_approved: filters.is_approved === undefined ? undefined : filters.is_approved === 'true',
  });
  const approveReview = useApproveReview();
  const hideReview = useRemoveReviewFromStorefront();
  const deleteReview = useDeleteReview();
  const toast = useToast();
  const { user } = useAuth();

  const reviews = useMemo(() => data?.data?.items ?? [], [data?.data?.items]);
  const totalItems = data?.data?.meta?.total ?? 0;
  const totalPages = data?.data?.meta?.last_page ?? 1;
  const approvedCount = reviews.filter((review) => review.is_approved).length;
  const averageRating =
    reviews.length > 0
      ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
      : 0;
  const isMutatingReview =
    approveReview.isPending || hideReview.isPending || deleteReview.isPending;
  const canModerateReview = user?.role === 'ADMIN';

  const handleApproveReview = (review: Review) => {
    approveReview.mutate(review.id, {
      onSuccess: () => toast.success('Review approved successfully'),
      onError: (error) => toast.error(error.message || 'Failed to approve review'),
    });
  };

  const handleDeleteReview = (review: Review) => {
    deleteReview.mutate(review.id, {
      onSuccess: () => toast.success('Review deleted successfully'),
      onError: (error) => toast.error(error.message || 'Failed to delete review'),
    });
  };

  const handleHideReview = (review: Review) => {
    hideReview.mutate(review.id, {
      onSuccess: () => toast.success('Review hidden from storefront'),
      onError: (error) => toast.error(error.message || 'Failed to hide review'),
    });
  };

  const renderReviewActions = (review: Review) => (
    <div className="flex items-center justify-end gap-1">
      {canModerateReview && !review.is_approved ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 w-8 rounded-full p-0 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700"
          disabled={isMutatingReview}
          onClick={(event) => {
            event.stopPropagation();
            handleApproveReview(review);
          }}
          title="Approve review"
        >
          <Check className="h-4 w-4" />
          <span className="sr-only">Approve review</span>
        </Button>
      ) : null}

      {canModerateReview && review.is_approved ? (
        <ConfirmDialog
          title="Hide review"
          description={`Hide "${review.title || 'this review'}" from the storefront? The review record will be kept and product stats will be recalculated.`}
          confirmText="Hide"
          trigger={
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 w-8 rounded-full p-0 text-amber-600 hover:bg-amber-50 hover:text-amber-700"
              disabled={isMutatingReview}
              title="Hide review"
            >
              <EyeOff className="h-4 w-4" />
              <span className="sr-only">Hide review</span>
            </Button>
          }
          onConfirm={() => handleHideReview(review)}
        />
      ) : null}

      {canModerateReview ? (
        <ConfirmDialog
          title="Delete review"
          description={`Are you sure you want to delete "${review.title || 'this review'}"? Product stats will be recalculated if needed.`}
          confirmText="Delete"
          trigger={
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 w-8 rounded-full p-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
              disabled={isMutatingReview}
              title="Delete review"
            >
              <Trash2 className="h-4 w-4" />
              <span className="sr-only">Delete review</span>
            </Button>
          }
          onConfirm={() => handleDeleteReview(review)}
        />
      ) : null}
    </div>
  );

  const columns: Column<Review>[] = [
    {
      header: 'Review',
      accessorKey: 'content',
      cell: (review) => (
        <div className="max-w-96 space-y-1">
          <div className="flex items-center gap-2">
            <RatingStars rating={review.rating} />
          </div>
          <p className="truncate text-sm font-medium text-foreground">
            {review.title || 'Untitled review'}
          </p>
          <p className="line-clamp-2 text-xs text-foreground/70">{review.content || 'N/A'}</p>
        </div>
      ),
    },
    {
      header: 'Product',
      accessorKey: 'product',
      cell: (review) => (
        <div className="max-w-56 space-y-1">
          {review.product?.slug ? (
            <Link
              href={`/products/details/${review.product.slug}`}
              className="block truncate text-sm font-medium text-foreground hover:underline"
            >
              {review.product.name}
            </Link>
          ) : (
            <p className="truncate text-sm font-medium text-foreground">
              {review.product?.name ?? 'N/A'}
            </p>
          )}
          <p className="truncate text-xs text-foreground/70">{review.product?.sku ?? 'No SKU'}</p>
        </div>
      ),
    },
    {
      header: 'Customer',
      accessorKey: 'customer',
      cell: (review) => (
        <div className="max-w-52 space-y-1">
          <p className="truncate text-sm font-medium text-foreground">
            {review.customer?.username ?? 'N/A'}
          </p>
          <p className="truncate text-xs text-foreground/70">{review.customer?.email ?? 'N/A'}</p>
        </div>
      ),
    },
    {
      header: 'Status',
      accessorKey: 'is_approved',
      cell: (review) => <ApprovalBadge approved={review.is_approved} />,
    },
    {
      header: 'Created',
      accessorKey: 'created_at',
      sortable: true,
      cell: (review) => (
        <div className="space-y-1 text-xs">
          <p className="font-normal">{formatDate(review.created_at, { showTime: false })}</p>
          <p className="text-xs text-foreground/70">
            {formatDate(review.created_at, { showTime: true }).split(' ')[1]}
          </p>
        </div>
      ),
    },
    {
      header: 'Actions',
      className: 'text-right',
      cell: (review) => (
        <DesktopTableActions
          label="Review actions"
          actions={
            canModerateReview
              ? [
                  ...(review.is_approved
                    ? [
                        {
                          label: 'Hide review',
                          icon: <EyeOff className="size-4" />,
                          disabled: isMutatingReview,
                          onSelect: () => handleHideReview(review),
                          confirm: {
                            title: 'Hide review',
                            description: `Hide "${review.title || 'this review'}" from the storefront? The review record will be kept and product stats will be recalculated.`,
                            confirmText: 'Hide',
                          },
                        },
                      ]
                    : [
                        {
                          label: 'Approve review',
                          icon: <Check className="size-4" />,
                          disabled: isMutatingReview,
                          onSelect: () => handleApproveReview(review),
                        },
                      ]),
                  {
                    label: 'Delete review',
                    icon: <Trash2 className="size-4" />,
                    disabled: isMutatingReview,
                    destructive: true,
                    onSelect: () => handleDeleteReview(review),
                    confirm: {
                      title: 'Delete review',
                      description: `Are you sure you want to delete "${review.title || 'this review'}"? Product stats will be recalculated if needed.`,
                      confirmText: 'Delete',
                    },
                  },
                ]
              : []
          }
        />
      ),
    },
  ];

  const renderSubRow = (review: Review) => (
    <div className="grid gap-4 border-t bg-muted/20 p-4 lg:grid-cols-[1.3fr_0.7fr]">
      <div className="space-y-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Review content
          </p>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{review.content || 'N/A'}</p>
        </div>

        {review.review_images?.length ? (
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Images
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {review.review_images.map((image) => {
                const imageUrl = image.asset?.url || image.asset?.path;

                return imageUrl ? (
                  <Image
                    key={image.id}
                    src={imageUrl}
                    alt={image.asset?.original_name || 'Review image'}
                    width={80}
                    height={80}
                    className="h-20 w-20 rounded-md border object-cover"
                  />
                ) : null;
              })}
            </div>
          </div>
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
        <div className="rounded-md border bg-background px-3 py-2">
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            Order item
          </p>
          <p className="mt-1 text-sm font-semibold">{review.order_item?.name ?? 'N/A'}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Order #{review.order_item?.order?.order_code ?? 'N/A'}
          </p>
        </div>
        <div className="rounded-md border bg-background px-3 py-2">
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            Updated
          </p>
          <p className="mt-1 text-sm font-semibold">
            {formatDate(review.updated_at, { showTime: true })}
          </p>
        </div>
      </div>
    </div>
  );

  const renderReviewDetailDialog = (review: Review) => (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 w-8 rounded-full p-0 text-muted-foreground hover:bg-primary/10 hover:text-primary"
          title="Open review detail"
        >
          <Maximize2 className="h-4 w-4" />
          <span className="sr-only">Open review detail</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="flex h-dvh max-h-dvh w-screen max-w-none flex-col overflow-hidden rounded-none p-0 sm:h-auto sm:max-h-[90vh] sm:w-[calc(100vw-2rem)] sm:max-w-2xl sm:rounded-lg">
        <DialogHeader className="shrink-0 border-b bg-muted/20 px-5 pb-4 pt-6 pr-11 text-left">
          <DialogTitle className="line-clamp-2 text-base font-semibold leading-6">
            {review.title || 'Untitled review'}
          </DialogTitle>
          <DialogDescription className="line-clamp-2">
            {review.customer?.username ?? 'Customer'} on {review.product?.name ?? 'N/A'}
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <div className="rounded-lg border bg-background px-3 py-3 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <RatingStars rating={review.rating} />
              <ApprovalBadge approved={review.is_approved} />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Created {formatDate(review.created_at, { showTime: true })}
            </p>
          </div>

          <div className="rounded-lg border bg-background px-3 py-3 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Review content
            </p>
            <p className="mt-3 whitespace-pre-wrap wrap-break-word text-sm leading-6">
              {review.content || 'N/A'}
            </p>
          </div>

          {review.review_images?.length ? (
            <div className="rounded-lg border bg-background px-3 py-3 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Images
              </p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {review.review_images.map((image) => {
                  const reviewImageUrl = image.asset?.url || image.asset?.path;

                  return reviewImageUrl ? (
                    <Image
                      key={image.id}
                      src={reviewImageUrl}
                      alt={image.asset?.original_name || 'Review image'}
                      width={120}
                      height={120}
                      className="aspect-square w-full rounded-md border object-cover"
                    />
                  ) : null;
                })}
              </div>
            </div>
          ) : null}

          <div className="grid gap-2 text-xs sm:grid-cols-2">
            <div className="rounded-lg border bg-muted/30 px-3 py-3">
              <p className="uppercase tracking-[0.18em] text-muted-foreground">Product</p>
              <p className="mt-1 font-semibold">{review.product?.name ?? 'N/A'}</p>
              <p className="mt-1 text-muted-foreground">{review.product?.sku ?? 'No SKU'}</p>
            </div>
            <div className="rounded-lg border bg-muted/30 px-3 py-3">
              <p className="uppercase tracking-[0.18em] text-muted-foreground">Customer</p>
              <p className="mt-1 font-semibold">{review.customer?.username ?? 'N/A'}</p>
              <p className="mt-1 text-muted-foreground">{review.customer?.email ?? 'N/A'}</p>
            </div>
            <div className="rounded-lg border bg-muted/30 px-3 py-3 sm:col-span-2">
              <p className="uppercase tracking-[0.18em] text-muted-foreground">Order item</p>
              <p className="mt-1 font-semibold">{review.order_item?.name ?? 'N/A'}</p>
              <p className="mt-1 text-muted-foreground">
                Order #{review.order_item?.order?.order_code ?? 'N/A'}
              </p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );

  const renderMobileCard = (review: Review) => {
    const imageUrl = getReviewImageUrl(review);

    return (
      <div className="overflow-hidden rounded-xl border border-border/70 bg-background shadow-sm">
        <div className="border-b bg-muted/20 px-4 py-3">
          <div className="flex items-start justify-between gap-4 text-xs">
            <div className="flex min-w-0 flex-col items-start gap-1">
              <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                Rating
              </p>
              <RatingStars rating={review.rating} />
            </div>
            <div className="flex min-w-0 flex-col items-end gap-1 text-right">
              <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                Status
              </p>
              <ApprovalBadge approved={review.is_approved} />
            </div>
          </div>
        </div>

        <div className="space-y-3 p-4">
          <div className="flex items-start gap-3">
            {imageUrl ? (
              <Image
                src={imageUrl}
                alt={review.title || 'Review image'}
                width={56}
                height={56}
                className="h-14 w-14 shrink-0 rounded-md border object-cover"
              />
            ) : null}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{review.title || 'Untitled'}</p>
              <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                {review.content || 'N/A'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg bg-muted/40 px-3 py-2">
              <p className="uppercase tracking-[0.18em] text-muted-foreground">Product</p>
              <p className="mt-1 truncate font-semibold">{review.product?.name ?? 'N/A'}</p>
            </div>
            <div className="rounded-lg bg-muted/40 px-3 py-2">
              <p className="uppercase tracking-[0.18em] text-muted-foreground">Customer</p>
              <p className="mt-1 truncate font-semibold">{review.customer?.username ?? 'N/A'}</p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-lg border border-dashed bg-muted/20 px-3 py-2">
            <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              Actions
            </span>
            <div className="flex items-center gap-1">{renderReviewActions(review)}</div>
          </div>
        </div>
        <div className="flex items-center justify-between gap-2 border-t px-4 py-3">
          <p className="truncate text-xs text-muted-foreground">
            {formatDate(review.created_at, { showTime: true })}
          </p>
          {renderReviewDetailDialog(review)}
        </div>
      </div>
    );
  };

  return (
    <ListLayOut>
      <div className="flex min-w-0 flex-col gap-4 sm:gap-6">
        <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Reviews</h1>
            <p className="mt-1 text-sm font-medium text-muted-foreground">
              Moderate customer reviews and inspect product feedback.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className={cn(
              'h-9 w-full border-dashed font-semibold transition-all sm:w-auto',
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
              <CardTitle className="text-sm font-medium">Total</CardTitle>
              <MessageSquareText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalItems}</div>
              <p className="text-xs text-muted-foreground">Matching reviews</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Approved</CardTitle>
              <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{approvedCount}</div>
              <p className="text-xs text-muted-foreground">On current page</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Average</CardTitle>
              <ShieldCheck className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{averageRating.toFixed(1)}</div>
              <p className="text-xs text-muted-foreground">Rating on current page</p>
            </CardContent>
          </Card>
        </div>

        <DataTableCard
          data={reviews}
          columns={columns}
          isLoading={isLoading}
          isFetching={isFetching}
          renderSubRow={renderSubRow}
          getRowId={(review) => review.id}
          renderMobileCard={renderMobileCard}
          emptyMessage="No reviews found."
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder="Search title, content, product, customer..."
          currentPage={currentPage}
          pageSize={pageSize}
          totalItems={totalItems}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
          sortField={sortField}
          sortOrder={sortOrder}
          onSort={handleSort}
          sortSelect={
            <div className="flex min-w-0 flex-col gap-2 sm:flex-row">
              <Select
                value={(filters.rating as string | undefined) ?? 'ALL_RATINGS'}
                onValueChange={(value) =>
                  setFilters((prev) => ({
                    ...prev,
                    rating: value === 'ALL_RATINGS' ? undefined : value,
                  }))
                }
              >
                <TableFilterSelect className="w-full sm:w-37.5">
                  <SelectValue placeholder="Rating" />
                </TableFilterSelect>
                <SelectContent>
                  <SelectItem value="ALL_RATINGS">All ratings</SelectItem>
                  {[5, 4, 3, 2, 1].map((rating) => (
                    <SelectItem key={rating} value={String(rating)}>
                      {rating} stars
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={(filters.is_approved as string | undefined) ?? 'ALL_APPROVAL'}
                onValueChange={(value) =>
                  setFilters((prev) => ({
                    ...prev,
                    is_approved: value === 'ALL_APPROVAL' ? undefined : value,
                  }))
                }
              >
                <TableFilterSelect className="w-full sm:w-37.5">
                  <SelectValue placeholder="Approval" />
                </TableFilterSelect>
                <SelectContent>
                  <SelectItem value="ALL_APPROVAL">All approval</SelectItem>
                  <SelectItem value="true">Approved</SelectItem>
                  <SelectItem value="false">Hidden</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={`${sortField ?? 'created_at'}:${sortOrder ?? 'desc'}`}
                onValueChange={(value) => {
                  if (value === 'none') {
                    clearSort();
                    return;
                  }
                  const [field, order] = value.split(':') as [string, 'asc' | 'desc'];
                  setSortDirect(field, order);
                }}
              >
                <TableFilterSelect className="w-full sm:w-42.5">
                  <SelectValue placeholder="Sort" />
                </TableFilterSelect>
                <SelectContent>
                  <SelectItem value="created_at:desc">Newest</SelectItem>
                  <SelectItem value="created_at:asc">Oldest</SelectItem>
                  <SelectItem value="rating:desc">Highest rating</SelectItem>
                  <SelectItem value="rating:asc">Lowest rating</SelectItem>
                  <SelectItem value="updated_at:desc">Recently updated</SelectItem>
                </SelectContent>
              </Select>
            </div>
          }
        />
      </div>
    </ListLayOut>
  );
}
