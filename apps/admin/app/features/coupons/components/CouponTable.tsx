import { type Column } from '@/app/components/data-table/data-table';
import { DataTableCard } from '@/app/components/data-table/data-table-card';
import { useCoupons, useDeleteCoupon } from '@/app/features/coupons/hooks/use-coupons';
import { useDebounce } from '@/app/hooks/use-debounce';
import { useTableControls } from '@/app/hooks/use-table-controls';
import { formatDate, useToast, type Coupon } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import { Tag, Trash2, Edit } from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';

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
            <div className="h-8 w-8 rounded bg-primary/10 flex items-center justify-center shrink-0">
              <Tag className="h-4 w-4 text-primary" />
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-primary font-mono">{coupon.code}</span>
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
        cell: (coupon) => (
          <span className="font-bold">
            {coupon.type === 'PERCENTAGE'
              ? `${coupon.discount_value}%`
              : `$${coupon.discount_value}`}
          </span>
        ),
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
              description={`Are you sure you want to delete coupon "${coupon.code}"?`}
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

    return (
      <div className="overflow-hidden rounded-xl border border-border/70 bg-background shadow-sm">
        <div className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Tag className="h-4 w-4 text-primary shrink-0" />
                <p className="truncate font-mono text-sm font-bold uppercase tracking-wider text-primary">
                  {coupon.code}
                </p>
              </div>
              <p className="mt-1 truncate text-sm font-semibold capitalize text-foreground">
                {coupon.name}
              </p>
            </div>
            <span
              className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                coupon.is_active
                  ? 'bg-emerald-100 text-gray-900-700'
                  : 'bg-amber-100 text-amber-700'
              }`}
            >
              {coupon.is_active ? 'Active' : 'Inactive'}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="rounded-lg bg-muted/40 px-3 py-2">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                Discount
              </p>
              <p className="mt-1 text-sm font-bold text-primary">
                {coupon.type === 'PERCENTAGE'
                  ? `${coupon.discount_value}%`
                  : `$${coupon.discount_value}`}
              </p>
            </div>
            <div className="rounded-lg bg-muted/40 px-3 py-2">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                Usage
              </p>
              <div className="mt-2 flex flex-col gap-1.5">
                <div className="flex items-center justify-between font-mono text-[10px] font-bold">
                  <span>{coupon.usage_count}</span>
                  <span className="text-muted-foreground">/ {coupon.usage_limit ?? '∞'}</span>
                </div>
                {coupon.usage_limit && (
                  <div className="h-1 w-full overflow-hidden rounded-full bg-muted-foreground/20">
                    <div
                      className="h-full bg-primary transition-all duration-500"
                      style={{ width: `${usagePercent}%` }}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-blue-600">
              {coupon.type}
            </span>
            <span className="rounded-md bg-purple-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-purple-600">
              {coupon.target}
            </span>
          </div>

          <div className="mt-3 rounded-lg border border-dashed border-border/70 px-3 py-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              Validity Period
            </p>
            <div className="mt-1 flex items-center justify-between text-[11px] font-medium font-mono text-muted-foreground">
              <span>{coupon.start_at ? formatDate(coupon.start_at) : 'No Start'}</span>
              <span className="px-2 opacity-50">→</span>
              <span>{coupon.end_at ? formatDate(coupon.end_at) : 'No Expiry'}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t bg-muted/5 px-4 py-2.5">
          <Link href={`/coupons/${coupon.id}`}>
            <Button variant="ghost" size="sm" className="h-8 px-3 text-xs font-semibold">
              <Edit className="mr-1.5 h-3.5 w-3.5" />
              Edit
            </Button>
          </Link>
          <ConfirmDialog
            title="Delete Coupon"
            description={`Are you sure you want to delete coupon "${coupon.code}"?`}
            trigger={
              <Button
                variant="ghost"
                size="sm"
                className="h-8 px-3 text-xs font-semibold text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                Delete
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
      </div>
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
