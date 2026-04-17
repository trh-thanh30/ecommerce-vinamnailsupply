'use client';

import type { Column } from '@/app/components/data-table/data-table';
import { DataTableCard } from '@/app/components/data-table/data-table-card';
import ListLayOut from '@/app/components/layout/list';
import { useBrands, useBrandStats, useDeleteBrand } from '@/app/features/brands/hooks/use-brands';
import { useDebounce } from '@/app/hooks/use-debounce';
import { useTableControls } from '@/app/hooks/use-table-controls';
import { useToast, type Brand, type BrandStatus } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import { cn } from '@repo/ui/lib/utils';
import { Skeleton } from '@repo/ui/skeleton';
import {
  Bookmark,
  CheckCircle2,
  Image as ImageIcon,
  Plus,
  RefreshCw,
  Trash2,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';

// ─── Status badge helper ──────────────────────────────────────────────────────

function getStatusBadgeClass(status: BrandStatus | string) {
  switch (status) {
    case 'ACTIVE':
      return 'bg-emerald-100 text-gray-900-700';
    case 'INACTIVE':
      return 'bg-amber-100 text-amber-700';
    default:
      return 'bg-destructive/10 text-destructive';
  }
}

function getStatusLabel(status: BrandStatus | string) {
  const map: Record<string, string> = {
    ACTIVE: 'Active',
    INACTIVE: 'Inactive',
  };
  return map[status] ?? status;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function BrandListView() {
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

  const {
    data,
    isLoading,
    isFetching: isFetchingBrands,
    refetch: refetchBrands,
  } = useBrands({
    q: debouncedSearch || undefined,
    limit: pageSize,
    page: currentPage,
    sort_by: sortField || 'created_at',
    sort: sortOrder || 'desc',
    createdAt:
      dateRange?.from || dateRange?.to
        ? {
            gte: dateRange.from,
            lte: dateRange.to,
          }
        : undefined,
  });

  const deleteBrand = useDeleteBrand();
  const {
    data: stats,
    isLoading: isLoadingStats,
    isFetching: isFetchingStats,
    refetch: refetchStats,
  } = useBrandStats();

  const isRefreshing = isFetchingBrands || isFetchingStats;
  const { error: toastError, success: toastSuccess } = useToast();

  const brands = useMemo<Brand[]>(() => data?.data ?? [], [data?.data]);
  const pagination = data?.pagination;

  const brandStats = useMemo(() => {
    return [
      {
        title: 'Total Brands',
        value: (stats?.data.total ?? 0).toString(),
        icon: Bookmark,
        description: 'Global brands catalog',
      },
      {
        title: 'Active',
        value: (stats?.data.active ?? 0).toString(),
        icon: CheckCircle2,
        description: 'Currently enabled',
      },
      {
        title: 'Inactive',
        value: (stats?.data.inactive ?? 0).toString(),
        icon: XCircle,
        description: 'Currently disabled',
      },
    ];
  }, [stats]);

  const columns: Column<Brand>[] = [
    {
      header: 'Brand',
      accessorKey: 'name',
      sortable: true,
      cell: (brand) => (
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded bg-muted flex items-center justify-center shrink-0 overflow-hidden">
            {brand.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={brand.logo_url} alt={brand.name} className="h-10 w-10 object-cover" />
            ) : (
              <ImageIcon className="h-5 w-5 text-muted-foreground" />
            )}
          </div>
          <Link
            href={`/brands/${brand.id}`}
            className="font-medium whitespace-nowrap hover:underline text-primary"
          >
            {brand.name}
          </Link>
        </div>
      ),
    },
    {
      header: 'Slug',
      accessorKey: 'slug',
      sortable: true,
      cell: (brand) => (
        <span className="text-muted-foreground font-mono text-xs">{brand.slug}</span>
      ),
    },
    {
      header: 'Status',
      accessorKey: 'status',
      sortable: true,
      cell: (brand) => (
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(brand.status)}`}
        >
          {getStatusLabel(brand.status)}
        </span>
      ),
    },
    {
      header: 'Actions',
      className: 'text-left',
      cell: (brand) => (
        <div className="flex items-center justify-start gap-2">
          <ConfirmDialog
            title="Delete Brand"
            description={
              <>
                Are you sure you want to delete the brand &quot;
                <strong>{brand.name}</strong>
                &quot;? This action cannot be undone.
              </>
            }
            trigger={
              <Button
                variant="ghost"
                size="icon"
                className="text-destructive hover:text-destructive hover:cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            }
            onConfirm={() => {
              deleteBrand.mutate(brand.id, {
                onSuccess: () => {
                  toastSuccess('Brand deleted successfully');
                },
                onError: (error) => {
                  toastError(error.message);
                },
              });
            }}
            confirmText="Delete Brand"
          />
        </div>
      ),
    },
  ];

  return (
    <ListLayOut>
      <div className="flex flex-col gap-6 h-full">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Brands</h2>
            <p className="text-muted-foreground">Manage your product brands.</p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="flex items-center gap-2 cursor-pointer"
              disabled={isRefreshing}
              onClick={() => {
                refetchBrands();
                refetchStats();
              }}
            >
              <RefreshCw className={cn('h-4 w-4', isRefreshing && 'animate-spin')} />
              {isRefreshing ? 'Refreshing...' : 'Refresh'}
            </Button>
            <Link href="/brands/create">
              <Button className="flex items-center gap-2 cursor-pointer">
                <Plus className="h-4 w-4" /> Add Brand
              </Button>
            </Link>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3 shrink-0">
          {isLoadingStats
            ? Array.from({ length: 3 }).map((_, i) => (
                <Card key={i}>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-4 w-4 rounded-full" />
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-8 w-16 mb-1" />
                    <Skeleton className="h-3 w-32" />
                  </CardContent>
                </Card>
              ))
            : brandStats.map((stat) => (
                <Card key={stat.title} className="hover:shadow-md transition-shadow">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                    <stat.icon className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{stat.value}</div>
                    <p className="text-xs text-muted-foreground mt-1">{stat.description}</p>
                  </CardContent>
                </Card>
              ))}
        </div>

        <div className="flex-1 min-h-0 flex flex-col">
          <DataTableCard
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Search brands..."
            dateRange={dateRange}
            onDateRangeChange={setDateRange}
            showDatePicker={true}
            data={brands}
            columns={columns}
            isLoading={isLoading}
            emptyMessage="No brands found."
            sortField={sortField}
            sortOrder={sortOrder}
            onSort={handleSort}
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={pagination?.total ?? 0}
            totalPages={pagination?.totalPages ?? 0}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
          />
        </div>
      </div>
    </ListLayOut>
  );
}
