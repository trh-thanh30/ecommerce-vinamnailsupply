import { type Column } from '@/app/components/data-table/data-table';
import { DataTableCard } from '@/app/components/data-table/data-table-card';
import { useCoupons, useDeleteCoupon } from '@/app/features/coupons/hooks/use-coupons';
import { formatCouponValue } from '@/app/features/coupons/utils/format-coupon-value';
import { useDebounce } from '@/app/hooks/use-debounce';
import { useTableControls } from '@/app/hooks/use-table-controls';
import { formatDate, STORE_TIME_ZONE, useToast, type Coupon } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import { cn } from '@repo/ui/lib/utils';
import { Tag, Trash2, Edit } from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';

const couponValidityDateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: STORE_TIME_ZONE,
});

export function CouponTable() {
  const {
    currentPage,
    pageSize,
    sortField,
    searchQuery,
    sortOrder,
    dateRange,
    setCurrentPage,
    setPageSize,
    setSearchQuery,
    setDateRange,
    handleSort,
  } = useTableControls();

  const debouncedSearch = useDebounce(searchQuery, 500);

  const { data, isLoading, isFetching } = useCoupons({
    search: debouncedSearch || undefined,
    limit: pageSize,
    page: currentPage,
    // sort_by: sortField || 'created_at',
    // sort: sortOrder || 'desc',
  });

  const deleteCoupon = useDeleteCoupon();
  const { success: toastSuccess } = useToast();
  const coupons = useMemo(() => data?.data ?? [], [data?.data]);
  const pagination = data?.pagination;

  const columns = useMemo<Column<Coupon>[]>(
    () => [
      {
        header: 'Coupon Info',
        accessorKey: 'code',
        sortable: true,
        cell: (coupon) => (
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded bg-muted flex items-center justify-center shrink-0">
              <Tag className="h-4 w-4 text-foreground" />
            </div>
            <div className="flex flex-col">
              <span className="font-semibold text-primary font-mono">{coupon.code}</span>
              <span className="text-xs text-muted-foreground">{coupon.name}</span>
            </div>
          </div>
        ),
      },
      {
        header: 'Type',
        accessorKey: 'type',
        cell: (coupon) => (
          <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
            {coupon.type}
          </span>
        ),
      },
      {
        header: 'Target',
        accessorKey: 'target',
        cell: (coupon) => (
          <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">
            {coupon.target}
          </span>
        ),
      },
      {
        header: 'Value',
        accessorKey: 'discount_value',
        cell: (coupon) => {
          const tiers = [...(coupon.quantity_tiers ?? [])].sort(
            (a, b) => a.min_quantity - b.min_quantity,
          );

          if (coupon.rule_type === 'QUANTITY_TIER' && tiers.length) {
            const visibleTiers = tiers.slice(0, 3);
            const hiddenTierCount = tiers.length - visibleTiers.length;

            return (
              <div className="grid min-w-[360px] grid-cols-3 gap-1.5">
                {visibleTiers.map((tier) => (
                  <span
                    key={tier.id ?? `${tier.min_quantity}-${tier.discount_value}`}
                    className="inline-flex min-w-0 items-center justify-center gap-1 rounded-md border border-primary-100 bg-primary-50 px-2 py-1 text-xs font-medium text-primary-700"
                  >
                    <span className="truncate">{tier.min_quantity} items</span>
                    <span className="text-primary-300">/</span>
                    <span>{Number(tier.discount_value)}%</span>
                  </span>
                ))}
                {hiddenTierCount > 0 && (
                  <span className="inline-flex items-center justify-center rounded-md bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
                    +{hiddenTierCount} more
                  </span>
                )}
              </div>
            );
          }

          return (
            <span className="inline-flex items-center rounded-md border border-primary-100 bg-primary-50 px-2 py-1 text-xs font-medium text-primary-700">
              {formatCouponValue(coupon)}
            </span>
          );
        },
      },
      {
        header: 'Usage',
        accessorKey: 'usage_count',
        cell: (coupon) => (
          <div className="flex flex-col">
            <span className="text-sm font-medium">
              {coupon.usage_count} / {coupon.usage_limit ?? '∞'}
            </span>
            <div className="w-16 h-1 bg-muted rounded-full mt-1 overflow-hidden">
              <div
                className="h-full bg-primary"
                style={{
                  width: `${coupon.usage_limit ? Math.min((coupon.usage_count / coupon.usage_limit) * 100, 100) : 0}%`,
                }}
              />
            </div>
          </div>
        ),
      },
      {
        header: 'Status',
        accessorKey: 'is_active',
        sortable: true,
        cell: (coupon) => (
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              coupon.is_active ? 'bg-emerald-100 text-gray-900-700' : 'bg-amber-100 text-amber-700'
            }`}
          >
            {coupon.is_active ? 'Active' : 'Inactive'}
          </span>
        ),
      },
      {
        header: 'Date Range',
        cell: (coupon) => (
          <div className="flex flex-col text-[10px] text-muted-foreground">
            <span>S: {coupon.start_at ? formatDate(coupon.start_at) : 'N/A'}</span>
            <span>E: {coupon.end_at ? formatDate(coupon.end_at) : 'N/A'}</span>
          </div>
        ),
      },
      {
        header: 'Actions',
        className: 'text-right',
        cell: (coupon) => (
          <div className="flex items-center justify-end gap-2">
            <Link href={`/coupons/${coupon.id}`}>
              <Button variant="ghost" size="icon">
                <Edit className="h-4 w-4" />
              </Button>
            </Link>
            <ConfirmDialog
              title="Delete Coupon"
              description={`Are you sure you want to permanently delete coupon "${coupon.code}"? This action cannot be undone.`}
              trigger={
                <Button variant="ghost" size="icon" className="text-destructive">
                  <Trash2 className="h-4 w-4" />
                </Button>
              }
              onConfirm={() => {
                deleteCoupon.mutate(coupon.id, {
                  onSuccess: () => toastSuccess('Coupon deleted successfully'),
                });
              }}
              confirmText="Delete"
            />
          </div>
        ),
      },
    ],
    [deleteCoupon, toastSuccess],
  );

  const renderMobileCard = (coupon: Coupon) => {
    const usagePercent = coupon.usage_limit
      ? Math.min((coupon.usage_count / coupon.usage_limit) * 100, 100)
      : 0;
    const tiers = [...(coupon.quantity_tiers ?? [])].sort(
      (a, b) => a.min_quantity - b.min_quantity,
    );
    const visibleTiers = tiers.slice(0, 3);
    const hiddenTierCount = tiers.length - visibleTiers.length;
    const isTieredCoupon = coupon.rule_type === 'QUANTITY_TIER' && tiers.length > 0;

    return (
      <article className="min-w-0 overflow-hidden rounded-xl border border-border/70 bg-background">
        <div className="flex items-start gap-2 p-3 pb-0">
          <Tag className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <div className="min-w-0">
            <Link
              href={`/coupons/${coupon.id}`}
              className="font-mono text-sm font-semibold leading-5 text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-primary [overflow-wrap:anywhere]"
            >
              {coupon.code}
            </Link>
            <p
              className="mt-1 line-clamp-2 text-sm leading-5 text-muted-foreground"
              title={coupon.name}
            >
              {coupon.name}
            </p>
          </div>
        </div>

        <dl className="space-y-3 p-3">
          <div className="grid grid-cols-2 gap-3">
            <div className={cn('min-w-0 space-y-1', isTieredCoupon && 'col-span-2')}>
              <dt className="text-xs text-muted-foreground">Discount</dt>
              <dd className="text-sm font-semibold tabular-nums text-foreground">
                {isTieredCoupon ? (
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-medium">
                    {visibleTiers.map((tier) => (
                      <span key={tier.id ?? `${tier.min_quantity}-${tier.discount_value}`}>
                        {tier.min_quantity} items / {Number(tier.discount_value)}%
                      </span>
                    ))}
                    {hiddenTierCount > 0 && (
                      <span className="font-normal text-muted-foreground">
                        +{hiddenTierCount} more
                      </span>
                    )}
                  </div>
                ) : (
                  formatCouponValue(coupon)
                )}
              </dd>
            </div>
            <div className={cn('min-w-0 space-y-1', isTieredCoupon && 'col-span-2')}>
              <dt className="text-xs text-muted-foreground">Usage</dt>
              <dd className="space-y-1.5">
                <p className="text-sm font-medium tabular-nums text-foreground">
                  {coupon.usage_count}{' '}
                  <span className="text-muted-foreground">/ {coupon.usage_limit ?? '∞'}</span>
                </p>
                {coupon.usage_limit ? (
                  <div
                    role="progressbar"
                    aria-label="Coupon usage"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={usagePercent}
                    className="h-1.5 w-full overflow-hidden rounded-full bg-muted-foreground/25"
                  >
                    <div
                      className="h-full bg-primary transition-[width] duration-200 motion-reduce:transition-none"
                      style={{ width: `${usagePercent}%` }}
                    />
                  </div>
                ) : null}
              </dd>
            </div>
          </div>

          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-3 text-xs leading-5">
              <dt className="text-muted-foreground">Discount type</dt>
              <dd className="min-w-0 text-right font-medium [overflow-wrap:anywhere]">
                {coupon.type}
              </dd>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs leading-5">
              <dt className="text-muted-foreground">Applies to</dt>
              <dd className="min-w-0 text-right font-medium [overflow-wrap:anywhere]">
                {coupon.target}
              </dd>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs leading-5">
              <dt className="text-muted-foreground">Rule</dt>
              <dd className="text-right font-medium">
                {coupon.rule_type === 'QUANTITY_TIER' ? 'Quantity tiers' : 'Flat discount'}
              </dd>
            </div>
            {coupon.rule_type === 'QUANTITY_TIER' && (
              <>
                <div className="grid grid-cols-2 gap-3 text-xs leading-5">
                  <dt className="text-muted-foreground">Extra coupon</dt>
                  <dd className="text-right font-medium">
                    {coupon.allow_coupon_stacking ? 'Allowed' : 'Not allowed'}
                  </dd>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs leading-5">
                  <dt className="text-muted-foreground">Loyalty points</dt>
                  <dd className="text-right font-medium">
                    {coupon.allow_loyalty_stacking ? 'Allowed' : 'Not allowed'}
                  </dd>
                </div>
              </>
            )}
          </div>
          <div className="min-w-0 space-y-1">
            <dt className="text-xs text-muted-foreground">Validity</dt>
            <dd className="text-xs font-medium leading-5 text-foreground">
              {coupon.start_at && coupon.end_at
                ? couponValidityDateFormatter.formatRange(
                    new Date(coupon.start_at),
                    new Date(coupon.end_at),
                  )
                : coupon.start_at
                  ? `From ${couponValidityDateFormatter.format(new Date(coupon.start_at))} · No expiry`
                  : coupon.end_at
                    ? `Until ${couponValidityDateFormatter.format(new Date(coupon.end_at))}`
                    : 'No start · No expiry'}
            </dd>
          </div>
        </dl>

        <div className="flex items-center gap-2 border-t border-border/70 px-3 py-2">
          <p className="mr-auto inline-flex items-center gap-1.5 text-xs font-normal text-muted-foreground">
            <span
              aria-hidden="true"
              className={cn(
                'h-1.5 w-1.5 shrink-0 rounded-full',
                coupon.is_active ? 'bg-emerald-500' : 'bg-amber-500',
              )}
            />
            {coupon.is_active ? 'Active' : 'Inactive'}
          </p>
          <Button asChild variant="ghost" size="sm" className="h-10 shrink-0 gap-2 px-3">
            <Link href={`/coupons/${coupon.id}`}>
              <Edit className="h-4 w-4" />
              Edit
            </Link>
          </Button>
          <ConfirmDialog
            title="Delete Coupon"
            description={`Are you sure you want to permanently delete coupon "${coupon.code}"? This action cannot be undone.`}
            trigger={
              <Button
                variant="ghost"
                size="icon"
                className="h-10 w-10 shrink-0 text-destructive hover:bg-destructive/10"
                aria-label={`Delete ${coupon.code}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            }
            onConfirm={() => {
              deleteCoupon.mutate(coupon.id, {
                onSuccess: () => toastSuccess('Coupon deleted successfully'),
              });
            }}
            confirmText="Delete"
          />
        </div>
      </article>
    );
  };

  return (
    <DataTableCard
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Search coupons..."
      dateRange={dateRange}
      onDateRangeChange={setDateRange}
      data={coupons}
      columns={columns}
      renderMobileCard={renderMobileCard}
      getRowId={(c) => c.id}
      isLoading={isLoading}
      isFetching={isFetching}
      emptyMessage="No coupons found."
      sortField={sortField}
      sortOrder={sortOrder}
      onSort={handleSort}
      currentPage={currentPage}
      pageSize={pageSize}
      totalItems={pagination?.total ?? 0}
      totalPages={pagination?.totalPages ?? 1}
      onPageChange={setCurrentPage}
      onPageSizeChange={setPageSize}
    />
  );
}
