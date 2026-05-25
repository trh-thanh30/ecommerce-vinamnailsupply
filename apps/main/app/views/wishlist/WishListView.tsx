'use client';
import { ProductCardItem } from '@/app/components/products/ProductCard';
import ProductToolbar from '@/app/components/products/ProductToolbar';
import ListPagination from '@/app/components/ui/ListPagination';
import MoreFiltersSidebar, { AdvancedFilters } from '@/app/components/ui/MoreFiltersSidebar';
import { useWishlist } from '@/app/hooks/useWishlist';
import { cn, getGridClasses } from '@/lib/utils';
import { useToast, type Product } from '@repo/shared';
import { useEffect, useMemo, useState } from 'react';

import { EmptyWishlist } from '@/app/components/wishlist/EmptyWishlist';
import { WishlistHeader } from '@/app/components/wishlist/WishlistHeader';
import { WishlistSkeleton } from '@/app/components/wishlist/WishlistSkeleton';
import { DEFAULT_PRICE_RANGE } from '@/lib/constants/filters';

export default function WishListView({ isProfileView = false }: { isProfileView?: boolean } = {}) {
  const { items, removeAll, syncWishlist, isLoading } = useWishlist();
  const [mounted, setMounted] = useState(false);
  const toast = useToast();

  // States for Toolbar
  const [gridCols, setGridCols] = useState(5);
  const [itemsPerPage, setItemsPerPage] = useState(15);
  const [sortValue, setSortValue] = useState('menu_order');
  const [currentPage, setCurrentPage] = useState(1);

  // Filter States
  const [selectedBrand, setSelectedBrand] = useState<string | null>(null);
  const [isMoreFiltersOpen, setIsMoreFiltersOpen] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState<AdvancedFilters>({
    minPrice: null,
    maxPrice: null,
    inStockOnly: false,
    isFeatured: false,
    brandId: null,
    categoryId: null,
  });

  const brandOptions = useMemo(() => {
    const options = new Map<string, string>();

    items.forEach((item) => {
      if (item.product?.brand_id && item.product.brand_name) {
        options.set(item.product.brand_id, item.product.brand_name);
      }
    });

    return Array.from(options, ([value, label]) => ({ label, value }));
  }, [items]);

  const categoryOptions = useMemo(() => {
    const options = new Map<string, string>();

    items.forEach((item) => {
      if (item.product?.category_id && item.product.category_name) {
        options.set(item.product.category_id, item.product.category_name);
      }
    });

    return Array.from(options, ([value, label]) => ({ label, value }));
  }, [items]);

  const wishlistPriceRange = useMemo(() => {
    const maxPrice = items.reduce((max, item) => {
      const price = Number(item.price);
      return Number.isFinite(price) ? Math.max(max, price) : max;
    }, DEFAULT_PRICE_RANGE.max);

    return {
      min: DEFAULT_PRICE_RANGE.min,
      max: Math.ceil(maxPrice),
    };
  }, [items]);

  useEffect(() => {
    setMounted(true);
    syncWishlist();

    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setGridCols(2);
      setItemsPerPage(10);
    }
  }, [syncWishlist]);

  // Reset to page 1 when sorting or items per page or filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [sortValue, itemsPerPage, selectedBrand, advancedFilters]);

  // Logic: Filter, Sort and Paginate
  const { filteredItems, processedItems } = useMemo(() => {
    let result = [...items];

    // 1. Filtering
    if (selectedBrand || advancedFilters.brandId) {
      const brandToFilter = selectedBrand || advancedFilters.brandId;
      result = result.filter((item) => item.product?.brand_id === brandToFilter);
    }

    if (advancedFilters.categoryId) {
      result = result.filter((item) => item.product?.category_id === advancedFilters.categoryId);
    }

    if (advancedFilters.isFeatured) {
      result = result.filter((item) => item.product?.is_featured);
    }

    if (advancedFilters.minPrice !== null) {
      result = result.filter((item) =>
        item.product ? Number(item.price) >= advancedFilters.minPrice! : true,
      );
    }

    if (advancedFilters.maxPrice !== null) {
      result = result.filter((item) =>
        item.product ? Number(item.price) <= advancedFilters.maxPrice! : true,
      );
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
  }, [items, sortValue, currentPage, itemsPerPage, selectedBrand, advancedFilters]);

  const totalPages = Math.ceil(filteredItems.length / itemsPerPage);

  if (!mounted || isLoading) {
    return <WishlistSkeleton />;
  }

  return (
    <div
      className={cn(
        'animate-in fade-in slide-in-from-bottom-4 duration-700',
        isProfileView ? 'space-y-10  w-full' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12',
      )}
    >
      <WishlistHeader
        itemCount={items.length}
        onClear={() => {
          removeAll();
          toast.success('Wishlist cleared successfully');
        }}
      />

      {items.length === 0 ? (
        <EmptyWishlist />
      ) : (
        <>
          {/* New ProductToolbar */}
          <div id="wishlist-listing-top">
            <ProductToolbar
              currentPage={currentPage}
              itemsPerPage={itemsPerPage}
              totalItems={filteredItems.length}
              setItemsPerPage={setItemsPerPage}
              gridCols={gridCols}
              setGridCols={setGridCols}
              sortValue={sortValue}
              onSortSelect={setSortValue}
              showSortOnMobile={true}
              brandOptions={brandOptions}
              selectedBrand={selectedBrand}
              setSelectedBrand={setSelectedBrand}
              advancedFilters={advancedFilters}
              setAdvancedFilters={setAdvancedFilters}
              onOpenAdvancedFilters={() => setIsMoreFiltersOpen(true)}
            />
          </div>

          <MoreFiltersSidebar
            isOpen={isMoreFiltersOpen}
            onClose={() => setIsMoreFiltersOpen(false)}
            initialFilters={advancedFilters}
            onApply={(filters) => setAdvancedFilters(filters)}
            brandOptions={brandOptions}
            categoryOptions={categoryOptions}
            priceRange={wishlistPriceRange}
            isLoading={isLoading}
          />

          {/* Grid/List Content */}
          <div className={cn('w-full', getGridClasses(gridCols))}>
            {processedItems.length === 0 ? (
              <div className="col-span-full flex flex-col items-center justify-center py-20 text-center">
                <p className="text-gray-500 text-lg font-medium">No items match your filters.</p>
                <button
                  onClick={() => {
                    setSelectedBrand(null);
                    setAdvancedFilters({
                      minPrice: null,
                      maxPrice: null,
                      inStockOnly: false,
                      isFeatured: false,
                      brandId: null,
                      categoryId: null,
                    });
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
                      quantity: item.product?.quantity ?? 0,
                      variants: [],
                    } as unknown as Product
                  }
                />
              ))
            )}
          </div>

          {/* Pagination & Footer Actions */}
          <div className="mt-16 flex flex-col items-center gap-4 pt-12 border-t border-gray-400/30">
            {totalPages > 1 && (
              <ListPagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                scrollTargetId="wishlist-listing-top"
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}
