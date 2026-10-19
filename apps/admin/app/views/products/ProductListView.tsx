'use client';

import type { Column } from '@/app/components/data-table/data-table';
import { DataTableCard } from '@/app/components/data-table/data-table-card';
import ListLayOut from '@/app/components/layout/list';
import type { Product, ProductStatus } from '@/app/features/products/api/product.api';
import { ProductExportDialog } from '@/app/features/products/components/ProductExportDialog';
import { useProductExport } from '@/app/features/products/hooks/use-product-export';
import {
  useDeleteProduct,
  useGlobalProductStats,
  useProducts,
} from '@/app/features/products/hooks/use-products';
import { useDebounce } from '@/app/hooks/use-debounce';
import { useTableControls } from '@/app/hooks/use-table-controls';
import { formatCurrency, formatDate, STORE_TIME_ZONE, useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import { cn } from '@repo/ui/lib/utils';
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { Skeleton } from '@repo/ui/skeleton';
import {
  AlertTriangle,
  ArrowUpDown,
  BarChart3,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  Edit,
  Package,
  Plus,
  RefreshCw,
  Settings,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useMemo, useState } from 'react';

// ─── Status badge helper ──────────────────────────────────────────────────────

function getStatusBadgeClass(status: ProductStatus | string) {
  switch (status) {
    case 'ACTIVE':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400';
    case 'INACTIVE':
      return 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400';
    case 'DRAFT':
    case 'PENDING':
      return 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-800/30 dark:text-gray-400';
  }
}

function getStatusLabel(status: ProductStatus | string) {
  const map: Record<string, string> = {
    ACTIVE: 'Active',
    INACTIVE: 'Inactive',
    DRAFT: 'Draft',
  };
  return map[status] ?? status;
}

const productCreatedDateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: STORE_TIME_ZONE,
});

function getAdminProductPrice(product: Product) {
  const variants = product.variants ?? [];
  const activeVariants = variants.filter((variant) => variant.is_active);
  const priceableVariants = activeVariants.length > 0 ? activeVariants : variants;

  if (priceableVariants.length > 0) {
    const lowestVariant = priceableVariants.reduce((lowest, variant) =>
      Number(variant.price) < Number(lowest.price) ? variant : lowest,
    );

    return {
      label: `From ${formatCurrency(lowestVariant.price)}`,
      caption: 'Variant price',
    };
  }

  return {
    label: formatCurrency(product.base_price),
    caption: 'Product price',
  };
}

export function ProductListView() {
  const {
    currentPage,
    pageSize,
    sortField,
    searchQuery,
    sortOrder,
    status,
    dateRange,
    setCurrentPage,
    setPageSize,
    clearSort,
    setSearchQuery,
    resetAll,
    setSortDirect,
    setStatus,
    setDateRange,
    handleSort,
  } = useTableControls();

  const debouncedSearch = useDebounce(searchQuery, 500);

  const {
    isExporting,
    isOpenExportDialog,
    setIsOpenExportDialog,
    selectedFields,
    handleToggleField,
    handleSelectAll,
    handleSelectDefault,
    handleClearAll,
    handleQuickExport,
    doExport,
  } = useProductExport({
    status,
    debouncedSearch,
  });

  const [isOpenActionsPopover, setIsOpenActionsPopover] = useState(false);

  const appliedDateRange =
    dateRange?.from && dateRange?.to
      ? {
          startDate: dateRange.from,
          endDate: dateRange.to,
        }
      : undefined;

  const {
    data,
    isLoading,
    isFetching: isFetchingProducts,
    refetch: refetchProducts,
  } = useProducts({
    q: debouncedSearch || undefined,
    limit: pageSize,
    page: currentPage,
    sort_by: sortField || 'created_at',
    sort: sortOrder || 'desc',
    status: status === 'ALL' ? undefined : (status as ProductStatus),
    startDate: appliedDateRange?.startDate,
    endDate: appliedDateRange?.endDate,
  });

  const {
    data: stats,
    isLoading: isStatsLoading,
    isFetching: isFetchingStats,
    refetch: refetchStats,
  } = useGlobalProductStats();

  const isRefreshing = isFetchingProducts || isFetchingStats;

  const deleteProduct = useDeleteProduct();
  const { success: toastSuccess } = useToast();

  const products = useMemo<Product[]>(() => data?.data ?? [], [data?.data]);
  const totalItems = data?.pagination?.total ?? 0;
  const totalPages = data?.pagination?.totalPages ?? 1;
  const hasActiveFilters = Boolean(
    searchQuery.trim() ||
    sortField ||
    sortOrder ||
    status !== 'ALL' ||
    dateRange?.from ||
    dateRange?.to,
  );
  const sortSelect = (
    <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
      <Select value={status} onValueChange={setStatus}>
        <SelectTrigger className="h-10 w-full gap-2 text-left text-xs font-semibold sm:w-40 [&>span]:truncate">
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL" className="text-xs font-medium text-muted-foreground">
            All statuses
          </SelectItem>
          <SelectItem value="ACTIVE" className="text-xs font-medium">
            Active
          </SelectItem>
          <SelectItem value="INACTIVE" className="text-xs font-medium">
            Inactive
          </SelectItem>
          <SelectItem value="DRAFT" className="text-xs font-medium">
            Draft
          </SelectItem>
        </SelectContent>
      </Select>

      <Select
        value={sortField && sortOrder ? `${sortField}__${sortOrder}` : 'none'}
        onValueChange={(value) => {
          if (value === 'none') {
            clearSort();
            return;
          }

          const [field, order] = value.split('__');
          if (field) {
            setSortDirect(field, (order ?? 'desc') as 'asc' | 'desc');
          }
        }}
      >
        <SelectTrigger className="h-10 w-full gap-2 text-left text-xs font-semibold sm:w-50 [&>span]:truncate">
          <div className="flex min-w-0 items-center gap-2">
            <ArrowUpDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <SelectValue placeholder="Sort by created" />
          </div>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="none" className="text-xs font-medium text-muted-foreground">
            Default order
          </SelectItem>
          <SelectItem value="created_at__desc" className="text-xs font-medium">
            <div className="flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Newest first</span>
            </div>
          </SelectItem>
          <SelectItem value="created_at__asc" className="text-xs font-medium">
            <div className="flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Oldest first</span>
            </div>
          </SelectItem>
        </SelectContent>
      </Select>

      {hasActiveFilters && (
        <Button
          variant="ghost"
          size="icon"
          className="h-10 w-10 shrink-0 border border-dashed text-muted-foreground transition-all hover:bg-destructive/10 hover:text-destructive"
          onClick={resetAll}
          title="Clear filters"
        >
          <X className="h-3.5 w-3.5" />
        </Button>
      )}
    </div>
  );

  // Compute stats from the real backend data
  const productStats = useMemo(() => {
    return [
      {
        title: 'Total Products',
        value: stats?.data?.total_products.toLocaleString() ?? '—',
        icon: Package,
        description: 'Across all categories',
      },
      {
        title: 'Active Products',
        value: stats?.data?.active_products.toLocaleString() ?? '—',
        icon: CheckCircle2,
        description: 'Available for purchase',
      },
      {
        title: 'Low Stock',
        value: stats?.data?.low_stock_count.toLocaleString() ?? '—',
        icon: AlertTriangle,
        description: 'Inventory below threshold',
      },
      {
        title: 'Out of Stock',
        value: stats?.data?.out_of_stock_count.toLocaleString() ?? '—',
        icon: XCircle,
        description: 'Currently unavailable',
      },
      {
        title: 'Total Items',
        value: stats?.data?.total_inventory.toLocaleString() ?? '—',
        icon: BarChart3,
        description: 'Total stock units',
      },
    ];
  }, [stats]);

  const renderMobileCard = useCallback(
    (product: Product) => {
      const imageUrl = product.images?.[0] || '/images/vinam-no-image-thumb.svg';
      const productPrice = getAdminProductPrice(product);

      return (
        <article className="min-w-0 overflow-hidden rounded-xl border border-border/70 bg-background">
          <Link
            href={`/products/details/${product.slug}`}
            className="relative block aspect-square w-full overflow-hidden bg-muted/20 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
            aria-label={`View ${product.name}`}
          >
            <Image
              src={imageUrl}
              alt={product.name}
              fill
              className="object-contain"
              sizes="(max-width: 767px) 100vw, 320px"
            />
          </Link>
          <dl className="space-y-3 p-3">
            <div className="min-w-0 space-y-1">
              <dt className="text-xs text-muted-foreground">Product name</dt>
              <dd>
                <Link
                  href={`/products/details/${product.slug}`}
                  className="line-clamp-2 text-sm font-semibold leading-5 text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-primary [overflow-wrap:anywhere]"
                  title={product.name}
                >
                  {product.name}
                </Link>
              </dd>
            </div>

            <div className="min-w-0 space-y-1">
              <dt className="text-xs text-muted-foreground">SKU</dt>
              <dd className="text-xs font-medium text-foreground [overflow-wrap:anywhere]">
                {product.sku || 'No SKU'}
              </dd>
            </div>

            {product.category_name && (
              <div className="min-w-0 space-y-1">
                <dt className="text-xs text-muted-foreground">Category</dt>
                <dd className="text-xs font-medium leading-5 text-foreground [overflow-wrap:anywhere]">
                  {product.category_name}
                </dd>
              </div>
            )}
            {product.brand_name && (
              <div className="min-w-0 space-y-1">
                <dt className="text-xs text-muted-foreground">Brand</dt>
                <dd className="text-xs font-medium leading-5 text-foreground [overflow-wrap:anywhere]">
                  {product.brand_name}
                </dd>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="min-w-0 space-y-1">
                <dt className="text-xs text-muted-foreground">Price</dt>
                <dd className="text-base font-semibold tabular-nums text-foreground">
                  {productPrice.label}
                </dd>
              </div>
              <div className="min-w-0 space-y-1">
                <dt className="text-xs text-muted-foreground">Created</dt>
                <dd className="text-xs font-medium leading-5 text-foreground">
                  <time
                    dateTime={product.created_at}
                    title={formatDate(product.created_at, { showTime: true })}
                  >
                    {productCreatedDateFormatter.format(new Date(product.created_at))}
                  </time>
                </dd>
              </div>
            </div>

            {Boolean(product.tags?.length) && (
              <div className="min-w-0 space-y-1">
                <dt className="text-xs text-muted-foreground">Tags</dt>
                <dd className="text-xs font-medium leading-5 text-foreground [overflow-wrap:anywhere]">
                  {product.tags
                    ?.slice(0, 2)
                    .map((tag) => tag.name)
                    .join(' · ')}
                </dd>
              </div>
            )}
          </dl>

          <div className="flex items-center justify-end gap-2 border-t border-border/70 px-3 py-2">
            <p className="mr-auto inline-flex min-w-0 items-center gap-1.5 text-xs font-normal text-muted-foreground">
              <span
                aria-hidden="true"
                className={cn(
                  'h-1.5 w-1.5 shrink-0 rounded-full',
                  product.status === 'ACTIVE'
                    ? 'bg-emerald-500'
                    : product.status === 'INACTIVE'
                      ? 'bg-amber-500'
                      : product.status === 'DRAFT' || product.status === 'PENDING'
                        ? 'bg-blue-500'
                        : 'bg-zinc-400',
                )}
              />
              {getStatusLabel(product.status)}
            </p>
            <Button asChild variant="ghost" size="sm" className="h-10 gap-2 px-3">
              <Link href={`/products/details/${product.slug}`}>
                <Edit className="h-4 w-4" />
                Edit
              </Link>
            </Button>
            <ConfirmDialog
              title="Delete Product"
              description={
                <>
                  Are you sure you want to delete the product &quot;
                  <strong>{product.name}</strong>
                  &quot;? This action cannot be undone.
                </>
              }
              trigger={
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 text-destructive hover:bg-destructive/10 hover:text-destructive"
                  aria-label={`Delete ${product.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              }
              onConfirm={() => {
                deleteProduct.mutate(product.id);
                if (!deleteProduct.isPending) {
                  toastSuccess('Product deleted successfully');
                }
              }}
              confirmText="Delete Product"
            />
          </div>
        </article>
      );
    },
    [deleteProduct, toastSuccess],
  );
  const columns: Column<Product>[] = [
    {
      header: '',
      accessorKey: 'id',
      className: 'w-[40px] px-0',
      cell: (product) => {
        const hasChildren = product.variants && product.variants.length > 0;
        return hasChildren ? (
          <div className="flex items-center justify-center">
            <ChevronRight className="h-4 w-4 text-muted-foreground group-data-[state=expanded]:rotate-90 transition-transform" />
          </div>
        ) : null;
      },
    },
    {
      header: 'Product',
      accessorKey: 'name',
      sortable: true,
      cell: (product) => {
        const imageUrl =
          product.images && product.images.length > 0
            ? product.images[0]
            : '/images/vinam-no-image-thumb.svg';

        return (
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded bg-muted flex items-center justify-center shrink-0 relative overflow-hidden">
              <Image
                src={imageUrl || ''}
                alt={product.name}
                fill
                className="object-cover"
                sizes="40px"
              />
            </div>
            <Link
              href={`/products/details/${product.slug}`}
              className="font-medium whitespace-nowrap hover:underline text-primary"
            >
              {product.name}
            </Link>
          </div>
        );
      },
    },
    {
      header: 'SKU',
      accessorKey: 'sku',
      sortable: true,
      cell: (product) => (
        <span className="text-muted-foreground font-semibold text-xs">{product.sku ?? '—'}</span>
      ),
    },
    {
      header: 'Category',
      accessorKey: 'category.name',
      sortable: false,
      cell: (product) => (
        <span
          className={`text-muted-foreground font-semibold text-xs ${product?.category_name ? 'bg-gray-100 py-1 px-2 rounded-md' : ''}`}
        >
          {product?.category_name ?? <span className="text-xs">No category in the product</span>}
        </span>
      ),
    },
    {
      header: 'Brand',
      accessorKey: 'brand.name',
      sortable: false,
      cell: (product) => (
        <span
          className={`text-muted-foreground font-semibold text-xs ${product?.brand_name ? 'bg-gray-100 py-1 px-2 rounded-md' : ''}`}
        >
          {product?.brand_name ?? <span className="text-xs">No brand in the product</span>}
        </span>
      ),
    },
    {
      header: 'Tags',
      accessorKey: 'tags',
      sortable: false,
      cell: (product) =>
        product?.tags?.length ? (
          <div className="flex whitespace-nowrap gap-1">
            {product.tags.map((tag) => (
              <span
                key={tag.name}
                className="bg-gray-100 text-muted-foreground font-semibold text-xs py-0.5 px-2 rounded-md"
              >
                {tag.name}
              </span>
            ))}
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">No tags</span>
        ),
    },
    {
      header: 'Price',
      accessorKey: 'base_price',
      sortable: true,
      cell: (product) => {
        const productPrice = getAdminProductPrice(product);

        return (
          <div className="flex flex-col">
            <span className="font-semibold">{productPrice.label}</span>
            <span className="text-[10px] font-medium text-muted-foreground">
              {productPrice.caption}
            </span>
          </div>
        );
      },
    },
    {
      header: 'Status',
      accessorKey: 'status',
      sortable: true,
      cell: (product) => (
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(product.status)}`}
        >
          {getStatusLabel(product.status)}
        </span>
      ),
    },
    {
      header: 'Created At',
      accessorKey: 'created_at',
      sortable: true,
      cell: (product) => (
        <span className="text-muted-foreground font-semibold text-xs">
          {formatDate(product.created_at, { showTime: true })}
        </span>
      ),
    },
    {
      header: 'Actions',
      className: 'text-left',
      cell: (product) => (
        <div className="flex items-center justify-start gap-2">
          <Link href={`/products/details/${product.slug}`}>
            <Button
              variant="ghost"
              size="icon"
              className="hover:cursor-pointer"
              aria-label={`Edit ${product.name}`}
              title="Edit product"
            >
              <Edit className="h-4 w-4" />
            </Button>
          </Link>
          <ConfirmDialog
            title="Delete Product"
            description={
              <>
                Are you sure you want to delete the product &quot;
                <strong>{product.name}</strong>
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
              deleteProduct.mutate(product.id);
              if (!deleteProduct.isPending) {
                toastSuccess('Product deleted successfully');
              }
            }}
            confirmText="Delete Product"
          />
        </div>
      ),
    },
  ];
  const renderSubRow = useCallback((product: Product) => {
    const variants = product.variants ?? [];
    const hasVariants = variants.length > 0;

    return (
      <div className="p-4 bg-muted/20 border-t border-b overflow-hidden">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <Package className="h-3 w-3" />
            <span>
              Variants of <span className="text-primary">{product.name}</span>
            </span>
          </div>
        </div>

        {!hasVariants ? (
          <div className="py-8 text-center text-sm text-muted-foreground italic">
            Product has no variants
          </div>
        ) : (
          <div className="rounded-md border bg-background overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead className="bg-muted/50 border-b">
                  <tr>
                    <th className="h-10 px-4 text-left align-middle font-semibold text-muted-foreground">
                      Variant Name
                    </th>
                    <th className="h-10 px-4 text-left align-middle font-semibold text-muted-foreground">
                      SKU
                    </th>
                    <th className="h-10 px-4 text-left align-middle font-semibold text-muted-foreground">
                      Price
                    </th>
                    <th className="h-10 px-4 text-left align-middle font-semibold text-muted-foreground">
                      Stock
                    </th>
                    <th className="h-10 px-4 text-left align-middle font-semibold text-muted-foreground">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {variants.map((variant) => (
                    <tr key={variant.id} className="border-b last:border-0 hover:bg-muted/30">
                      <td className="p-4 py-2 align-middle font-medium">{variant.name}</td>
                      <td className="p-4 py-2 align-middle text-muted-foreground text-xs font-mono">
                        {variant.sku}
                      </td>
                      <td className="p-4 py-2 align-middle font-semibold">
                        ${Number(variant.price).toFixed(2)}
                      </td>
                      <td className="p-4 py-2 align-middle">
                        <span
                          className={`font-semibold ${variant.quantity <= variant.min_quantity ? 'text-destructive' : 'text-gray-900-600'}`}
                        >
                          {variant.quantity || 0}
                        </span>
                      </td>
                      <td className="p-4 py-2 align-middle">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(variant.is_active ? 'ACTIVE' : 'INACTIVE')}`}
                        >
                          {variant.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }, []);

  return (
    <ListLayOut>
      <div className="flex min-w-0 flex-col gap-4 sm:gap-6">
        <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Products</h2>
            <p className="text-muted-foreground">Manage your product catalog and inventory.</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button
              variant="outline"
              className="flex w-full items-center justify-center gap-2 cursor-pointer sm:w-auto"
              disabled={isRefreshing}
              onClick={() => {
                refetchProducts();
                refetchStats();
              }}
            >
              <RefreshCw className={cn('h-4 w-4', isRefreshing && 'animate-spin')} />
              {isRefreshing ? 'Refreshing...' : 'Refresh'}
            </Button>
            <Link href="/products/create">
              <Button className="flex w-full items-center justify-center gap-2 cursor-pointer sm:w-auto">
                <Plus className="h-4 w-4" /> Add Product
              </Button>
            </Link>
            <Popover open={isOpenActionsPopover} onOpenChange={setIsOpenActionsPopover}>
              <PopoverTrigger asChild>
                <Button
                  size={'lg'}
                  variant="outline"
                  className="flex w-full items-center justify-center gap-2 cursor-pointer sm:w-auto"
                >
                  Actions
                  <ChevronDown
                    className={cn(
                      'h-4 w-4 transition-transform duration-200',
                      isOpenActionsPopover && 'rotate-180',
                    )}
                  />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-(--radix-popover-trigger-width) sm:w-48 p-1" align="end">
                <div className="flex flex-col gap-0.5">
                  <Link href="/products/import" className="w-full">
                    <Button
                      variant="ghost"
                      className="w-full justify-start text-left text-sm font-normal h-9 px-2 hover:cursor-pointer"
                      onClick={() => setIsOpenActionsPopover(false)}
                    >
                      <Upload className="h-4 w-4 mr-2" />
                      Import
                    </Button>
                  </Link>
                  <Button
                    variant="ghost"
                    className="w-full justify-start text-left text-sm font-normal h-9 px-2 hover:cursor-pointer"
                    onClick={handleQuickExport}
                    disabled={isExporting}
                  >
                    <Download className={cn('h-4 w-4 mr-2', isExporting && 'animate-bounce')} />
                    {isExporting ? 'Exporting...' : 'Quick Export'}
                  </Button>
                  <Button
                    variant="ghost"
                    className="w-full justify-start text-left text-sm font-normal h-9 px-2 hover:cursor-pointer"
                    onClick={() => {
                      setIsOpenActionsPopover(false);
                      setIsOpenExportDialog(true);
                    }}
                  >
                    <Settings className="h-4 w-4 mr-2" />
                    Export Settings
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid min-w-0 gap-4 md:grid-cols-3 lg:grid-cols-5">
          {isStatsLoading
            ? Array.from({ length: 5 }).map((_, i) => (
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
            : productStats.map((stat) => (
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
            searchPlaceholder="Search products..."
            dateRange={dateRange}
            onDateRangeChange={setDateRange}
            showDatePicker={true}
            sortSelect={sortSelect}
            data={products}
            columns={columns}
            renderMobileCard={renderMobileCard}
            renderSubRow={renderSubRow}
            getRowId={(p) => p.id}
            isLoading={isLoading}
            emptyMessage="No products found."
            sortField={sortField}
            sortOrder={sortOrder}
            onSort={handleSort}
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={totalItems}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
          />
        </div>
      </div>

      <ProductExportDialog
        open={isOpenExportDialog}
        onOpenChange={setIsOpenExportDialog}
        selectedFields={selectedFields}
        onToggleField={handleToggleField}
        onSelectAll={handleSelectAll}
        onSelectDefault={handleSelectDefault}
        onClearAll={handleClearAll}
        onExport={() => doExport(selectedFields)}
        isExporting={isExporting}
      />
    </ListLayOut>
  );
}
