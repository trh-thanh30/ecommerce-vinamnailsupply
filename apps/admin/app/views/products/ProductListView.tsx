'use client';

import type { Column } from '@/app/components/data-table/data-table';
import { DataTableCard } from '@/app/components/data-table/data-table-card';
import ListLayOut from '@/app/components/layout/list';
import type { Product, ProductStatus } from '@/app/features/products/api/product.api';
import { useDeleteProduct, useProducts } from '@/app/features/products/hooks/use-products';
import { useDebounce } from '@/app/hooks/use-debounce';
import { useTableControls } from '@/app/hooks/use-table-controls';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Skeleton } from '@repo/ui/skeleton';
import {
  AlertTriangle,
  CheckCircle2,
  Image as ImageIcon,
  Package,
  Plus,
  Trash2,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';

// ─── Status badge helper ──────────────────────────────────────────────────────

function getStatusBadgeClass(status: ProductStatus | string) {
  switch (status) {
    case 'ACTIVE':
      return 'bg-emerald-100 text-emerald-700';
    case 'INACTIVE':
      return 'bg-amber-100 text-amber-700';
    case 'DRAFT':
      return 'bg-blue-100 text-blue-700';
    default:
      return 'bg-destructive/10 text-destructive';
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

  const { data, isLoading } = useProducts({
    q: debouncedSearch || undefined,
    limit: pageSize,
    page: currentPage,
    sort_by: sortField || 'created_at',
    sort: sortOrder || 'desc',
  });

  const deleteProduct = useDeleteProduct();

  const products = useMemo<Product[]>(() => data?.data ?? [], [data?.data]);
  // const total = data?.meta?.total ?? 0;
  // const totalPages = data?.meta?.last_page ?? 1;

  // Compute stats from the full dataset
  const productStats = useMemo(() => {
    const active = products.filter((p) => p.status === 'ACTIVE').length;
    const lowStock = 0; // inventory info not included in list — placeholder
    const outOfStock = 0;
    return [
      {
        title: 'Total Products',
        // value: total.toString(),
        icon: Package,
        description: 'Across all categories',
      },
      {
        title: 'Active',
        value: active.toString(),
        icon: CheckCircle2,
        description: 'Available for purchase',
      },
      {
        title: 'Low Stock',
        value: lowStock.toString(),
        icon: AlertTriangle,
        description: 'Needs reordering soon',
      },
      {
        title: 'Out of Stock',
        value: outOfStock.toString(),
        icon: XCircle,
        description: 'Currently unavailable',
      },
    ];
  }, [products]);

  const columns: Column<Product>[] = [
    {
      header: 'Product',
      accessorKey: 'name',
      sortable: true,
      cell: (product) => (
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded bg-muted flex items-center justify-center shrink-0">
            {product.thumbnail_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={product.thumbnail_url}
                alt={product.name}
                className="h-10 w-10 object-cover rounded"
              />
            ) : (
              <ImageIcon className="h-5 w-5 text-muted-foreground" />
            )}
          </div>
          <Link
            href={`/products/details/${product.id}`}
            className="font-medium whitespace-nowrap hover:underline text-primary"
          >
            {product.name}
          </Link>
        </div>
      ),
    },
    {
      header: 'SKU',
      accessorKey: 'sku',
      sortable: true,
      cell: (product) => (
        <span className="text-muted-foreground font-mono text-xs">{product.sku ?? '—'}</span>
      ),
    },
    {
      header: 'Category',
      accessorKey: 'category.name',
      sortable: false,
      cell: (product) => product.category?.name ?? '—',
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
      header: 'Actions',
      className: 'text-right',
      cell: (product) => (
        <div className="flex items-center justify-start">
          <Button
            variant="ghost"
            size="icon"
            className="text-destructive hover:text-destructive cursor-pointer"
            disabled={deleteProduct.isPending}
            onClick={() => deleteProduct.mutate(product.id)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <ListLayOut>
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Products</h2>
          <p className="text-muted-foreground">Manage your product catalog and inventory.</p>
        </div>
        <Link href="/products/create">
          <Button className="flex items-center gap-2 cursor-pointer">
            <Plus className="h-4 w-4" /> Add Product
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {isLoading
          ? Array.from({ length: 4 }).map((_, i) => (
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

      <DataTableCard
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search products..."
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        showDatePicker={true}
        data={products}
        columns={columns}
        isLoading={isLoading}
        emptyMessage="No products found."
        sortField={sortField}
        sortOrder={sortOrder}
        onSort={handleSort}
        currentPage={currentPage}
        pageSize={pageSize}
        // totalItems={total}
        // totalPages={totalPages}
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
      />
    </ListLayOut>
  );
}
