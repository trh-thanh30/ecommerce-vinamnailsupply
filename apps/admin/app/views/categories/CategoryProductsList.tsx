'use client';

import type { Column } from '@/app/components/data-table/data-table';
import { DataTableCard } from '@/app/components/data-table/data-table-card';
import {
  productApi,
  productKeys,
  type Product,
  type ProductStatus,
} from '@/app/features/products/api/product.api';
import { useProducts } from '@/app/features/products/hooks/use-products';
import { useDebounce } from '@/app/hooks/use-debounce';
import { useTableControls } from '@/app/hooks/use-table-controls';
import { EditProductModal } from '@/app/views/products/components/EditProductModal';
import { formatDate, useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { cn } from '@repo/ui/lib/utils';
import { useQueryClient } from '@tanstack/react-query';
import { Edit, Loader2, Package } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useMemo, useState } from 'react';

interface CategoryProductsListProps {
  categoryId: string;
}

function getStatusBadgeClass(status: ProductStatus | string) {
  switch (status) {
    case 'ACTIVE':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400';
    case 'INACTIVE':
      return 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400';
    case 'DRAFT':
      return 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-800/30 dark:text-gray-400';
  }
}

function getStatusLabel(status: ProductStatus | string) {
  const labels: Record<string, string> = {
    ACTIVE: 'Active',
    INACTIVE: 'Inactive',
    DRAFT: 'Draft',
  };

  return labels[status] ?? status;
}

function getProductImage(product: Product) {
  return product.images?.[0] || '/images/vinam-no-image-thumb.svg';
}

function getProductPrice(product: Product) {
  const variants = product.variants ?? [];
  const activeVariants = variants.filter((variant) => variant.is_active);
  const priceableVariants = activeVariants.length > 0 ? activeVariants : variants;

  if (priceableVariants.length > 0) {
    const lowestVariant = priceableVariants.reduce((lowest, variant) =>
      Number(variant.price) < Number(lowest.price) ? variant : lowest,
    );

    return `From $${Number(lowestVariant.price).toFixed(2)}`;
  }

  return `$${Number(product.base_price).toFixed(2)}`;
}

export function CategoryProductsList({ categoryId }: CategoryProductsListProps) {
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [loadingProductId, setLoadingProductId] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const toast = useToast();

  const {
    currentPage,
    pageSize,
    searchQuery,
    sortField,
    sortOrder,
    setCurrentPage,
    setPageSize,
    setSearchQuery,
    handleSort,
  } = useTableControls({
    initialSort: { field: 'created_at', order: 'desc' },
  });

  const debouncedSearch = useDebounce(searchQuery, 500);

  const { data, isLoading, isFetching } = useProducts({
    category_id: categoryId,
    q: debouncedSearch || undefined,
    limit: pageSize,
    page: currentPage,
    sort_by: sortField || 'created_at',
    sort: sortOrder || 'desc',
  });

  const products = useMemo<Product[]>(() => data?.data ?? [], [data?.data]);
  const totalItems = data?.pagination?.total ?? 0;
  const totalPages = data?.pagination?.totalPages ?? 1;

  const openProductEditor = async (product: Product) => {
    if (loadingProductId) return;

    setLoadingProductId(product.id);
    try {
      const fullProduct = await queryClient.fetchQuery({
        queryKey: productKeys.detail(product.id),
        queryFn: () => productApi.getById(product.id),
        staleTime: 30_000,
      });

      if (fullProduct.slug) {
        queryClient.setQueryData(productKeys.detail(fullProduct.slug), fullProduct);
      }
      setEditingProductId(fullProduct.id);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to load product details');
    } finally {
      setLoadingProductId(null);
    }
  };

  const columns: Column<Product>[] = [
    {
      header: 'Product',
      accessorKey: 'name',
      sortable: true,
      cell: (product) => (
        <div className="flex items-center gap-3">
          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded bg-muted">
            <Image
              src={getProductImage(product)}
              alt={product.name}
              fill
              className="object-cover"
              sizes="40px"
            />
          </div>
          <div className="min-w-0 max-w-[14rem] lg:max-w-[18rem]">
            <Link
              href={`/products/details/${product.slug}`}
              className="block max-w-full truncate font-medium text-primary hover:underline"
              title={product.name}
            >
              {product.name}
            </Link>
            <span className="block truncate text-xs font-semibold text-muted-foreground">
              {product.sku ?? 'NO-SKU'}
            </span>
          </div>
        </div>
      ),
    },
    {
      header: 'Brand',
      accessorKey: 'brand_name',
      cell: (product) => (
        <span className="text-xs font-semibold text-muted-foreground">
          {product.brand_name || 'No brand'}
        </span>
      ),
    },
    {
      header: 'Price',
      accessorKey: 'base_price',
      sortable: true,
      cell: (product) => <span className="font-semibold">{getProductPrice(product)}</span>,
    },
    {
      header: 'Category',
      accessorKey: 'category_name',
      cell: (product) => (
        <span className="block max-w-[12rem] truncate text-xs font-semibold text-muted-foreground">
          {product.category_name || 'No category'}
        </span>
      ),
    },
    {
      header: 'Status',
      accessorKey: 'status',
      sortable: true,
      cell: (product) => (
        <span
          className={cn(
            'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold',
            getStatusBadgeClass(product.status),
          )}
        >
          {getStatusLabel(product.status)}
        </span>
      ),
    },
    {
      header: 'Created',
      accessorKey: 'created_at',
      sortable: true,
      cell: (product) => (
        <span className="text-xs font-semibold text-muted-foreground">
          {formatDate(product.created_at, { showTime: true })}
        </span>
      ),
    },
    {
      header: 'Actions',
      className: 'text-right',
      cell: (product) => {
        const isLoadingProduct = loadingProductId === product.id;

        return (
          <div className="flex justify-end">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              aria-label={`Edit ${product.name}`}
              title="Edit product"
              disabled={Boolean(loadingProductId)}
              onClick={() => void openProductEditor(product)}
            >
              {isLoadingProduct ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Edit className="h-4 w-4" />
              )}
            </Button>
          </div>
        );
      },
    },
  ];

  const renderMobileCard = (product: Product) => {
    const isLoadingProduct = loadingProductId === product.id;

    return (
      <div className="overflow-hidden rounded-xl border border-border/70 bg-background shadow-sm">
        <div className="flex items-start gap-3 px-4 pt-4">
          <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-muted">
            <Image
              src={getProductImage(product)}
              alt={product.name}
              fill
              className="object-cover"
              sizes="56px"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Link
                  href={`/products/details/${product.slug}`}
                  className="block max-w-[11rem] truncate text-sm font-semibold text-primary hover:underline"
                  title={product.name}
                >
                  {product.name}
                </Link>
                <p className="mt-1 truncate text-[11px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
                  {product.sku ?? 'NO-SKU'}
                </p>
              </div>

              <span
                className={cn(
                  'inline-flex shrink-0 items-center rounded-full border px-2 py-1 text-[10px] font-semibold',
                  getStatusBadgeClass(product.status),
                )}
              >
                {getStatusLabel(product.status)}
              </span>
            </div>
          </div>
        </div>

        <div className="grid gap-2 px-4 pb-4 pt-3">
          <span className="block w-full truncate rounded-md bg-gray-100 px-3 py-2 text-[10px] font-semibold uppercase leading-4 tracking-wider text-muted-foreground">
            {product.category_name || 'No category'}
          </span>
          {product.brand_name ? (
            <span className="w-fit rounded-md bg-blue-50 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-blue-600">
              {product.brand_name}
            </span>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-2 border-t px-4 py-3">
          <div className="rounded-lg bg-muted/40 px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Price
            </p>
            <p className="mt-1 truncate text-sm font-bold">{getProductPrice(product)}</p>
          </div>
          <div className="rounded-lg border border-dashed border-border/70 px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Created
            </p>
            <p className="mt-1 truncate text-xs font-medium text-foreground">
              {formatDate(product.created_at)}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end border-t px-4 py-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 gap-2 px-3 text-xs"
            aria-label={`Edit ${product.name}`}
            disabled={Boolean(loadingProductId)}
            onClick={() => void openProductEditor(product)}
          >
            {isLoadingProduct ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Edit className="h-3.5 w-3.5" />
            )}
            Edit
          </Button>
        </div>
      </div>
    );
  };

  return (
    <>
      <section className="mx-auto max-w-4xl space-y-3 pb-10">
        <div className="min-w-0 space-y-1">
          <h3 className="flex min-w-0 items-center gap-2 text-lg font-semibold">
            <Package className="h-4 w-4 shrink-0 text-muted-foreground" />
            <span className="truncate">Products in this category</span>
          </h3>
          <p className="text-sm text-muted-foreground">Products assigned to this category tree.</p>
        </div>

        <DataTableCard
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder="Search products in this category..."
          data={products}
          columns={columns}
          renderMobileCard={renderMobileCard}
          getRowId={(product) => product.id}
          isLoading={isLoading}
          isFetching={isFetching}
          emptyMessage="No products are assigned to this category."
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
      </section>
      <EditProductModal
        open={Boolean(editingProductId)}
        productId={editingProductId}
        onOpenChange={(open) => {
          if (!open) setEditingProductId(null);
        }}
      />
    </>
  );
}
