'use client';

import type { Column } from '@/app/components/data-table/data-table';
import { DataTableCard } from '@/app/components/data-table/data-table-card';
import ListLayOut from '@/app/components/layout/list';
import type { Product, ProductStatus } from '@/app/features/products/api/product.api';
import {
  useDeleteProduct,
  useGlobalProductStats,
  useProducts,
} from '@/app/features/products/hooks/use-products';
import { useDebounce } from '@/app/hooks/use-debounce';
import { useTableControls } from '@/app/hooks/use-table-controls';
import { formatDate, useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import { cn } from '@repo/ui/lib/utils';
import { Skeleton } from '@repo/ui/skeleton';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  Package,
  Plus,
  RefreshCw,
  Trash2,
  XCircle,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useMemo } from 'react';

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

// ─── Component ────────────────────────────────────────────────────────────────

export function ProductListView() {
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
    isFetching: isFetchingProducts,
    refetch: refetchProducts,
  } = useProducts({
    q: debouncedSearch || undefined,
    limit: pageSize,
    page: currentPage,
    sort_by: sortField || 'created_at',
    sort: sortOrder || 'desc',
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
            : 'https://placehold.co/400x400?text=No+Image';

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
      cell: (product) => (
        <span className="font-semibold">${Number(product.base_price).toFixed(2)}</span>
      ),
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
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-widest border ${variant.is_active ? 'bg-emerald-100 text-emerald-800 border-emerald-200' : 'bg-amber-100 text-amber-800 border-amber-200'}`}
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
      <div className="flex flex-col gap-6 h-full">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Products</h2>
            <p className="text-muted-foreground">Manage your product catalog and inventory.</p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="flex items-center gap-2 cursor-pointer"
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
              <Button className="flex items-center gap-2 cursor-pointer">
                <Plus className="h-4 w-4" /> Add Product
              </Button>
            </Link>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-5">
          {isStatsLoading
            ? Array.from({ length: 5 }).map((_, i) => (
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
            : productStats.map((stat) => (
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
            searchPlaceholder="Search products..."
            dateRange={dateRange}
            onDateRangeChange={setDateRange}
            showDatePicker={true}
            data={products}
            columns={columns}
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
    </ListLayOut>
  );
}
