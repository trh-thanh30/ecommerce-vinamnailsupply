'use client';

import type { Column } from '@/app/components/data-table/data-table';
import { DataTableCard } from '@/app/components/data-table/data-table-card';
import ListLayOut from '@/app/components/layout/list';
import { useBrands, useBrandStats, useDeleteBrand } from '@/app/features/brands/hooks/use-brands';
import { useDebounce } from '@/app/hooks/use-debounce';
import { useTableControls } from '@/app/hooks/use-table-controls';
import { useExportExcel } from '@/app/hooks/use-export-excel';
import { formatDate, STORE_TIME_ZONE, useToast, type Brand, type BrandStatus } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import { cn } from '@repo/ui/lib/utils';
import { Skeleton } from '@repo/ui/skeleton';
import {
  Bookmark,
  CheckCircle2,
  Download,
  Edit,
  Image as ImageIcon,
  Plus,
  RefreshCw,
  Trash2,
  XCircle,
} from 'lucide-react';
import Image from 'next/image';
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

const brandCreatedDateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: STORE_TIME_ZONE,
});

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

  const { exportExcel, isExporting } = useExportExcel();

  const handleExportExcel = () => {
    exportExcel(
      '/brand/export',
      {
        q: debouncedSearch || undefined,
      },
      'brand.xlsx',
    );
  };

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
          <Link href={`/brands/${brand.id}`}>
            <Button
              variant="ghost"
              size="icon"
              className="hover:cursor-pointer"
              aria-label={`Edit ${brand.name}`}
              title="Edit brand"
            >
              <Edit className="h-4 w-4" />
            </Button>
          </Link>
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

  const renderMobileCard = (brand: Brand) => (
    <article className="min-w-0 overflow-hidden rounded-xl border border-border/70 bg-background">
      <Link
        href={`/brands/${brand.id}`}
        className="relative block aspect-square w-full overflow-hidden bg-muted/20 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
        aria-label={`View ${brand.name}`}
      >
        {brand.logo_url ? (
          <Image
            src={brand.logo_url}
            alt={brand.name}
            fill
            className="object-contain"
            sizes="(max-width: 767px) 100vw, 320px"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <ImageIcon className="h-12 w-12 text-muted-foreground/60" aria-hidden="true" />
          </div>
        )}
      </Link>

      <dl className="space-y-3 p-3">
        <div className="min-w-0 space-y-1">
          <dt className="text-xs text-muted-foreground">Brand name</dt>
          <dd>
            <Link
              href={`/brands/${brand.id}`}
              className="line-clamp-2 text-sm font-semibold leading-5 text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-primary [overflow-wrap:anywhere]"
              title={brand.name}
            >
              {brand.name}
            </Link>
          </dd>
        </div>
        <div className="min-w-0 space-y-1">
          <dt className="text-xs text-muted-foreground">Slug</dt>
          <dd className="text-xs font-medium text-foreground [overflow-wrap:anywhere]">
            {brand.slug}
          </dd>
        </div>
        <div className="min-w-0 space-y-1">
          <dt className="text-xs text-muted-foreground">Created</dt>
          <dd className="text-xs font-medium leading-5 text-foreground">
            <time
              dateTime={new Date(brand.created_at).toISOString()}
              title={formatDate(brand.created_at)}
            >
              {brandCreatedDateFormatter.format(new Date(brand.created_at))}
            </time>
          </dd>
        </div>
      </dl>

      <div className="flex items-center gap-2 border-t border-border/70 px-3 py-2">
        <p className="mr-auto inline-flex min-w-0 items-center gap-1.5 text-xs font-normal text-muted-foreground">
          <span
            aria-hidden="true"
            className={cn(
              'h-1.5 w-1.5 shrink-0 rounded-full',
              brand.status === 'ACTIVE' ? 'bg-emerald-500' : 'bg-amber-500',
            )}
          />
          {getStatusLabel(brand.status)}
        </p>
        <Button asChild variant="ghost" size="sm" className="h-10 shrink-0 gap-2 px-3">
          <Link href={`/brands/${brand.id}`}>
            <Edit className="h-4 w-4" />
            Edit
          </Link>
        </Button>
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
              className="h-10 w-10 text-destructive hover:bg-destructive/10 hover:text-destructive"
              aria-label={`Delete ${brand.name}`}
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
    </article>
  );

  return (
    <ListLayOut>
      <div className="flex min-w-0 flex-col gap-4 sm:gap-6">
        <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Brands</h2>
            <p className="text-muted-foreground">Manage your product brands.</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button
              variant="outline"
              className="flex w-full items-center justify-center gap-2 cursor-pointer sm:w-auto"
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
              <Button className="flex w-full items-center justify-center gap-2 cursor-pointer sm:w-auto">
                <Plus className="h-4 w-4" /> Add Brand
              </Button>
            </Link>
            <Button
              variant="outline"
              className="flex w-full items-center justify-center gap-2 sm:w-auto"
              onClick={handleExportExcel}
              disabled={isExporting}
            >
              <Download className={cn('h-4 w-4', isExporting && 'animate-bounce')} />
              {isExporting ? 'Exporting...' : 'Export Excel'}
            </Button>
          </div>
        </div>

        <div className="grid min-w-0 shrink-0 gap-4 md:grid-cols-3">
          {isLoadingStats
            ? Array.from({ length: 3 }).map((_, i) => (
                <Card key={i} className="min-w-0">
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
                <Card key={stat.title} className="min-w-0 transition-shadow hover:shadow-md">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="min-w-0 truncate text-sm font-medium">
                      {stat.title}
                    </CardTitle>
                    <stat.icon className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{stat.value}</div>
                    <p className="text-xs text-muted-foreground mt-1">{stat.description}</p>
                  </CardContent>
                </Card>
              ))}
        </div>

        <div className="flex min-w-0 flex-col lg:flex-1 lg:min-h-0">
          <DataTableCard
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Search brands..."
            dateRange={dateRange}
            onDateRangeChange={setDateRange}
            showDatePicker={true}
            data={brands}
            columns={columns}
            renderMobileCard={renderMobileCard}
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
