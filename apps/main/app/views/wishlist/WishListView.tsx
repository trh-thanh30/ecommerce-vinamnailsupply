'use client';
import React, { useEffect, useState, useMemo } from 'react';
import { useWishlist } from '@/app/hooks/useWishlist';
import { ProductCardItem } from '@/app/components/products/ProductCard';
import ProductToolbar from '@/app/components/products/ProductToolbar';
import MoreFiltersSidebar, { AdvancedFilters } from '@/app/components/ui/MoreFiltersSidebar';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from '@/app/components/ui/Pagination-Shadcn';
import { cn, getGridClasses } from '@/lib/utils';
import { useToast, type Product } from '@repo/shared';
import { useBrands } from '@/app/hooks/useBrand';

import { WishlistHeader } from '@/app/components/wishlist/WishlistHeader';
import { EmptyWishlist } from '@/app/components/wishlist/EmptyWishlist';
import { WishlistSkeleton } from '@/app/components/wishlist/WishlistSkeleton';
import { renderPaginationItems } from '@/app/components/wishlist/WishlistPagination';
import SortSelect from '@/app/components/ui/SortSelect';

const COLOR_OPTIONS = [
  { label: 'Red', value: 'red', colorHex: '#ef4444' },
  { label: 'Pink', value: 'pink', colorHex: '#ec4899' },
  { label: 'Nude', value: 'nude', colorHex: '#fcd34d' },
  { label: 'Black', value: 'black', colorHex: '#000000' },
  { label: 'White', value: 'white', colorHex: '#ffffff' },
];

const PRICE_OPTIONS = [
  { label: 'Under £10', value: 'under-10' },
  { label: '£10 - £20', value: '10-20' },
  { label: 'Over £20', value: 'over-20' },
];

export default function WishListView({ isProfileView = false }: { isProfileView?: boolean } = {}) {
  const { items, removeItem, syncWishlist, isLoading } = useWishlist();
  const [mounted, setMounted] = useState(false);
  const toast = useToast();

  // States for Toolbar
  const [gridCols, setGridCols] = useState(4);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [sortValue, setSortValue] = useState('menu_order');
  const [currentPage, setCurrentPage] = useState(1);

  // Filter States
  const [selectedBrand, setSelectedBrand] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [selectedPrice, setSelectedPrice] = useState<string | null>(null);
  const [isMoreFiltersOpen, setIsMoreFiltersOpen] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState<AdvancedFilters>({
    finishes: [],
    sizes: [],
    inStockOnly: false,
  });

  const { data: brandsData } = useBrands({ limit: 100 });
  const brandOptions = brandsData?.data.map((b) => ({ label: b.name, value: b.id })) || [];

  useEffect(() => {
    setMounted(true);
    syncWishlist();
  }, [syncWishlist]);

  // Reset to page 1 when sorting or items per page or filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [sortValue, itemsPerPage, selectedBrand, selectedColor, selectedPrice, advancedFilters]);

  // Logic: Filter, Sort and Paginate
  const { filteredItems, processedItems } = useMemo(() => {
    let result = [...items];

    // 1. Filtering
    if (selectedBrand) {
      result = result.filter((item) => item.product?.brand_id === selectedBrand);
    }

    if (selectedPrice) {
      if (selectedPrice === 'under-10') {
        result = result.filter((item) => Number(item.price) < 10);
      } else if (selectedPrice === '10-20') {
        result = result.filter((item) => Number(item.price) >= 10 && Number(item.price) <= 20);
      } else if (selectedPrice === 'over-20') {
        result = result.filter((item) => Number(item.price) > 20);
      }
    }

    // Advanced Filters (Mocking logic since WishItem doesn't have all metadata)
    if (advancedFilters.inStockOnly) {
      // Assuming all wishlist items are "in stock" for simplicity or check item.product.quantity
      result = result.filter((item) => (item.product?.quantity ?? 0) > 0);
    }

    // 2. Sort
    if (sortValue === 'price') {
      result.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sortValue === 'price-desc') {
      result.sort((a, b) => Number(b.price) - Number(a.price));
    } else if (sortValue === 'popularity') {
      // Use product's view_count if available
      result.sort((a, b) => (b.product?.view_count || 0) - (a.product?.view_count || 0));
    } else if (sortValue === 'date') {
      result.sort((a, b) => new Date(b.added_at).getTime() - new Date(a.added_at).getTime());
    }

    const filteredCount = result.length;

    // 3. Pagination
    const startIndex = (currentPage - 1) * itemsPerPage;
    const paginated = result.slice(startIndex, startIndex + itemsPerPage);

    return { filteredItems: result, processedItems: paginated, totalFiltered: filteredCount };
  }, [items, sortValue, currentPage, itemsPerPage, selectedBrand, selectedPrice, advancedFilters]);

  const totalPages = Math.ceil(filteredItems.length / itemsPerPage);

  if (!mounted || isLoading) {
    return <WishlistSkeleton />;
  }

  return (
    <div
      className={cn(
        'animate-in fade-in slide-in-from-bottom-4 duration-700',
        isProfileView ? 'pt-0 pb-12 w-full' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12',
      )}
    >
      <WishlistHeader
        itemCount={items.length}
        onClear={() => {
          items.forEach((item) => removeItem(item.product_id, item.variant_id || undefined));
          toast.success('Wishlist cleared successfully');
        }}
        renderLeft={<SortSelect value={sortValue} onSelect={setSortValue} align="left" />}
      />

      {items.length === 0 ? (
        <EmptyWishlist />
      ) : (
        <>
          {/* New ProductToolbar */}
          <ProductToolbar
            currentPage={currentPage}
            itemsPerPage={itemsPerPage}
            totalItems={filteredItems.length}
            setItemsPerPage={setItemsPerPage}
            gridCols={gridCols}
            setGridCols={setGridCols}
            sortValue={sortValue}
            onSortSelect={setSortValue}
            showSortOnMobile={false}
            brandOptions={brandOptions}
            selectedBrand={selectedBrand}
            setSelectedBrand={setSelectedBrand}
            colorOptions={COLOR_OPTIONS}
            selectedColor={selectedColor}
            setSelectedColor={setSelectedColor}
            priceOptions={PRICE_OPTIONS}
            selectedPrice={selectedPrice}
            setSelectedPrice={setSelectedPrice}
            advancedFilters={advancedFilters}
            setAdvancedFilters={setAdvancedFilters}
            onOpenAdvancedFilters={() => setIsMoreFiltersOpen(true)}
          />

          <MoreFiltersSidebar
            isOpen={isMoreFiltersOpen}
            onClose={() => setIsMoreFiltersOpen(false)}
            initialFilters={advancedFilters}
            onApply={(filters) => setAdvancedFilters(filters)}
          />

          {/* Grid/List Content */}
          <div className={cn('w-full', getGridClasses(gridCols))}>
            {processedItems.length === 0 ? (
              <div className="col-span-full flex flex-col items-center justify-center py-20 text-center">
                <p className="text-gray-500 text-lg font-medium">No items match your filters.</p>
                <button
                  onClick={() => {
                    setSelectedBrand(null);
                    setSelectedPrice(null);
                    setAdvancedFilters({ finishes: [], sizes: [], inStockOnly: false });
                  }}
                  className="mt-4 text-primary-500 font-semibold hover:underline"
                >
                  Clear all filters
                </button>
              </div>
            ) : (
              processedItems.map((item) => (
                <ProductCardItem
                  key={`${item.product_id}-${item.variant_id}`}
                  variant={gridCols === 1 ? 'list' : 'default'}
                  className={gridCols === 1 ? 'max-w-full' : 'w-full'}
                  product={
                    {
                      id: item.product_id,
                      images: item.variant?.image_url
                        ? [item.variant.image_url]
                        : item.product?.images && item.product.images.length > 0
                          ? item.product.images
                          : ['/images/placeholder.png'],
                      slug: item.product?.slug || item.product_id,
                      name: item.product_name || item.variant_name || 'Unnamed Product',
                      category_name: item.product?.category_name || 'Wishlist Item',
                      brand_name: item.product?.brand_name,
                      base_price: item.price,
                      sale_price: item.price,
                    } as unknown as Product
                  }
                />
              ))
            )}
          </div>

          {/* Pagination & Footer Actions */}
          <div className="mt-16 flex flex-col items-center gap-4 pt-12 border-t border-gray-400/30">
            {totalPages > 1 && (
              <>
                <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                  Page {currentPage} of {totalPages}
                </p>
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
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
