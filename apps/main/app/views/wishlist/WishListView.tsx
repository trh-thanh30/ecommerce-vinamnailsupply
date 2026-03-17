'use client';
import React, { useEffect, useState, useMemo } from 'react';
import { useWishlist } from '@/app/hooks/useWishlist';
import { Heart, Trash2, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { ProductCardItem } from '@/app/components/products/ProductCard';
import ViewAsSelector from '@/app/components/ui/ViewAsSelector';
import ItemsPerPageSelector from '@/app/components/ui/ItemsPerPageSelector';
import SortSelect from '@/app/components/ui/SortSelect';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/app/components/ui/Pagination-Shadcn';
import { cn } from '@/lib/utils';

export default function WishListView() {
  const { items, removeItem } = useWishlist();
  const [mounted, setMounted] = useState(false);

  // States for Toolbar
  const [gridCols, setGridCols] = useState(4);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [sortBy, setSortBy] = useState('menu_order');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    setMounted(true);
  }, []);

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
  const showingFrom = items.length === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const showingTo = Math.min(currentPage * itemsPerPage, items.length);

  if (!mounted) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-pulse">
        <div className="h-8 w-48 bg-emerald/5 rounded mb-8" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="aspect-4/5 bg-emerald/5 rounded-none" />
          ))}
        </div>
      </div>
    );
  }

  const getGridClasses = () => {
    if (gridCols === 1) return 'flex flex-col gap-0';
    return cn(
      'grid gap-4 md:gap-6',
      gridCols === 2 && 'grid-cols-2',
      gridCols === 3 && 'grid-cols-2 md:grid-cols-3',
      gridCols === 4 && 'grid-cols-2 lg:grid-cols-4',
      gridCols === 5 && 'grid-cols-2 lg:grid-cols-5',
    );
  };

  const renderPaginationItems = () => {
    const pages = [];
    for (let i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || (i >= currentPage - 1 && i <= currentPage + 1)) {
        pages.push(
          <PaginationItem key={i}>
            <PaginationLink
              onClick={() => setCurrentPage(i)}
              isActive={currentPage === i}
              className="cursor-pointer"
            >
              {i}
            </PaginationLink>
          </PaginationItem>,
        );
      } else if (i === currentPage - 2 || i === currentPage + 2) {
        pages.push(
          <PaginationItem key={i}>
            <PaginationEllipsis />
          </PaginationItem>,
        );
      }
    }
    return pages;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-in fade-in duration-700">
      {/* Header & Title */}
      <div className="mb-10">
        <h1 className="text-3xl font-bold text-emerald tracking-tight">My Wishlist</h1>
        <p className="text-[11px] font-bold text-emerald/40 uppercase tracking-[0.2em] mt-2">
          Keep track of your favorite items
        </p>
      </div>

      {items.length > 0 ? (
        <>
          {/* Enhanced Toolbar */}
          <div className="bg-white border border-[#eaddcf]/60 rounded-2xl shadow-sm mb-10 overflow-hidden">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6 p-5 md:px-8 md:py-5">
              <div className="flex items-center gap-1 text-[11px] font-black uppercase tracking-[0.2em] text-emerald/40">
                <span className="text-zinc-400 mr-2">SHOWING</span>
                <span className="text-emerald">
                  {showingFrom}-{showingTo}
                </span>
                <span className="text-zinc-400 mx-2">OF</span>
                <span className="text-emerald">{items.length}</span>
                <span className="text-zinc-400 ml-1">RESULTS</span>
              </div>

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
          <div className={getGridClasses()}>
            {processedItems.map((item) => (
              <ProductCardItem
                key={item.id}
                variant={gridCols === 1 ? 'list' : 'default'}
                product={{
                  id: item.id,
                  img: item.image,
                  link: `/product/${item.id}`,
                  productName: item.name,
                  category: 'Wishlist Item',
                  originPrice: item.price,
                  priceNow: item.price,
                }}
              />
            ))}
          </div>

          {/* Pagination & Footer Actions */}
          <div className="mt-16 flex flex-col md:flex-row items-center justify-between gap-8 border-t border-[#eaddcf]/30 pt-10">
            <button
              onClick={() => {
                if (confirm('Clear all items from your wishlist?')) {
                  items.forEach((item) => removeItem(item.id));
                }
              }}
              className="flex items-center gap-2 text-[10px] font-black text-emerald/40 hover:text-red-500 transition-colors uppercase tracking-widest group"
            >
              <Trash2 size={14} className="group-hover:scale-110 transition-transform" />
              Clear Wishlist
            </button>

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

                  {renderPaginationItems()}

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
      ) : (
        /* Enhanced Empty State */
        <div className="bg-[#fff9f3] border-2 border-dashed border-[#eaddcf] rounded-[3rem] p-16 md:p-24 flex flex-col items-center text-center animate-in zoom-in duration-700">
          <div className="relative mb-8 group">
            <div className="absolute -inset-4 bg-emerald/5 rounded-full scale-0 group-hover:scale-100 transition-transform duration-700" />
            <div className="w-24 h-24 bg-white rounded-full shadow-xl shadow-emerald/5 flex items-center justify-center relative">
              <Heart size={48} className="text-emerald/20" />
            </div>
          </div>

          <h3 className="text-2xl font-bold text-emerald mb-3 tracking-tight">
            Your Wishlist is Empty
          </h3>
          <p className="text-emerald/50 text-sm max-w-sm mb-10 leading-relaxed font-medium">
            Discover our collection of premium nail supplies and save your favorites here.
          </p>

          <Link
            href="/"
            className="group flex items-center gap-3 bg-emerald text-[#fff9f3] px-10 py-4 rounded-2xl font-black text-[11px] uppercase tracking-[0.2em] hover:bg-emerald/90 shadow-xl shadow-emerald/10 transition-all duration-300 active:scale-95"
          >
            Start Exploring
            <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      )}
    </div>
  );
}
