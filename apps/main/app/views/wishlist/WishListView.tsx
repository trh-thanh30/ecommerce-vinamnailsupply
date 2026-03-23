'use client';
import React, { useEffect, useState, useMemo } from 'react';
import { useWishlist } from '@/app/hooks/useWishlist';
import { ProductCardItem } from '@/app/components/products/ProductCard';
import ViewAsSelector from '@/app/components/ui/ViewAsSelector';
import ItemsPerPageSelector from '@/app/components/ui/ItemsPerPageSelector';
import SortSelect from '@/app/components/ui/SortSelect';
import ShowingResults from '@/app/components/ui/ShowingResults';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from '@/app/components/ui/Pagination-Shadcn';
import { cn, getGridClasses } from '@/lib/utils';
import { useToast, type Product } from '@repo/shared';

import { WishlistHeader } from '@/app/components/wishlist/WishlistHeader';
import { EmptyWishlist } from '@/app/components/wishlist/EmptyWishlist';
import { WishlistSkeleton } from '@/app/components/wishlist/WishlistSkeleton';
import { renderPaginationItems } from '@/app/components/wishlist/WishlistPagination';

export default function WishListView() {
  const { items, removeItem, syncWishlist } = useWishlist();
  const [mounted, setMounted] = useState(false);
  const toast = useToast();

  // States for Toolbar
  const [gridCols, setGridCols] = useState(4);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [sortBy, setSortBy] = useState('menu_order');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    setMounted(true);
    syncWishlist();
  }, [syncWishlist]);

  // Reset to page 1 when sorting or items per page changes
  useEffect(() => {
    setCurrentPage(1);
  }, [sortBy, itemsPerPage, items.length]);

  // Logic: Sort and Paginate
  const processedItems = useMemo(() => {
    let result = [...items];

    // 1. Sort
    if (sortBy === 'price') {
      result.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      result.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'popularity' || sortBy === 'date') {
      // For now, these are the same as default since we don't have the data
      result = [...items];
    }

    // 2. Pagination
    const startIndex = (currentPage - 1) * itemsPerPage;
    return result.slice(startIndex, startIndex + itemsPerPage);
  }, [items, sortBy, currentPage, itemsPerPage]);

  const totalPages = Math.ceil(items.length / itemsPerPage);

  if (!mounted) {
    return <WishlistSkeleton />;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-in fade-in duration-700">
      <WishlistHeader
        itemCount={items.length}
        onClear={() => {
          items.forEach((item) => removeItem(item.product_id, item.variant_id || undefined));
          toast.success('Wishlist cleared successfully');
        }}
      />

      {items.length === 0 ? (
        <EmptyWishlist />
      ) : (
        <>
          {/* Toolbar */}
          <div className="bg-white border border-gray-400/60 rounded-2xl shadow-sm mb-10">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6 p-5 md:px-8 md:py-5">
              <ShowingResults
                currentPage={currentPage}
                itemsPerPage={itemsPerPage}
                totalItems={items.length}
                className="text-gray-900/40"
              />

              <div className="flex flex-wrap items-center justify-center gap-4 md:gap-8">
                <ViewAsSelector current={gridCols} onChange={setGridCols} />
                <div className="hidden md:block w-px h-6 bg-[#eaddcf]/30" />
                <ItemsPerPageSelector value={itemsPerPage} onChange={setItemsPerPage} />
                <div className="hidden md:block w-px h-6 bg-[#eaddcf]/30" />
                <SortSelect value={sortBy} onSelect={setSortBy} />
              </div>
            </div>
          </div>

          {/* Grid/List Content */}
          <div className={getGridClasses(gridCols)}>
            {processedItems.map((item) => (
              <ProductCardItem
                key={`${item.product_id}-${item.variant_id}`}
                variant={gridCols === 1 ? 'list' : 'default'}
                product={
                  {
                    id: item.product_id, // Use actual product_id
                    images: item.variant?.image_url
                      ? [item.variant.image_url]
                      : item.product?.images && item.product.images.length > 0
                        ? item.product.images
                        : ['/images/placeholder.png'], // Fallback image
                    slug: item.product?.slug || item.product_id,
                    name: item.product_name || item.variant_name || 'Unnamed Product',
                    category_name: 'Wishlist Item',
                    base_price: item.price,
                    sale_price: item.price,
                  } as unknown as Product
                }
              />
            ))}
          </div>

          {/* Pagination & Footer Actions */}
          <div className="mt-16 flex justify-end border-t border-gray-400/30 pt-10">
            {totalPages > 1 && (
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                      className={cn(
                        'cursor-pointer',
                        currentPage === 1 && 'pointer-events-none opacity-50',
                      )}
                    />
                  </PaginationItem>

                  {renderPaginationItems(currentPage, totalPages, setCurrentPage)}

                  <PaginationItem>
                    <PaginationNext
                      onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                      className={cn(
                        'cursor-pointer',
                        currentPage === totalPages && 'pointer-events-none opacity-50',
                      )}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            )}
          </div>
        </>
      )}
    </div>
  );
}
