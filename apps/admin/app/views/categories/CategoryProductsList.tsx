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
import { formatCurrency, formatDate, STORE_TIME_ZONE, useToast } from '@repo/shared';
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

const productCreatedDateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: STORE_TIME_ZONE,
});

function getProductPrice(product: Product) {
  const variants = product.variants ?? [];
  const activeVariants = variants.filter((variant) => variant.is_active);
  const priceableVariants = activeVariants.length > 0 ? activeVariants : variants;

  if (priceableVariants.length > 0) {
    const lowestVariant = priceableVariants.reduce((lowest, variant) =>
      Number(variant.price) < Number(lowest.price) ? variant : lowest,
    );

    return `From ${formatCurrency(lowestVariant.price)}`;
  }

  return formatCurrency(product.base_price);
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
      <article className="min-w-0 overflow-hidden rounded-xl border border-border/70 bg-background">
        <Link
          href={`/products/details/${product.slug}`}
          className="relative block aspect-square w-full overflow-hidden bg-muted/20 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
          aria-label={`View ${product.name}`}
        >
          <Image
            src={getProductImage(product)}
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
                {getProductPrice(product)}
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
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-10 gap-2 px-3"
            aria-label={`Edit ${product.name}`}
            disabled={Boolean(loadingProductId)}
            onClick={() => void openProductEditor(product)}
          >
            {isLoadingProduct ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Edit className="h-4 w-4" />
            )}
            Edit
          </Button>
        </div>
      </article>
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
