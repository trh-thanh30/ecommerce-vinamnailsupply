'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import { ChevronRight, Grid2X2, List, SlidersHorizontal } from 'lucide-react';
import SortSelect from '@/app/components/ui/SortSelect';
import QuickFilterDropdown from '@/app/components/ui/QuickFilterDropdown';
import MoreFiltersSidebar, { AdvancedFilters } from '@/app/components/ui/MoreFiltersSidebar';
import { ProductCardItem } from '@/app/components/products/ProductCard';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/app/components/ui/Pagination-Shadcn';

interface Product {
  id: string;
  productName: string;
  category: string;
  img: string;
  originPrice: number;
  priceNow: number;
  link: string;
  popularity: number;
  createdAt: string;
}

const BRAND_OPTIONS = [
  { label: 'OPI', value: 'opi' },
  { label: 'CND', value: 'cnd' },
  { label: 'Essie', value: 'essie' },
  { label: 'Gelish', value: 'gelish' },
  { label: 'DND', value: 'dnd' },
];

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

const BASE_PRODUCTS: Omit<Product, 'id' | 'link'>[] = [
  {
    productName: 'CND Shellac – Base Coat 12.5ml & Top Coat 15ml COMBO',
    category: 'CND Shellac Essentials',
    img: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/09/shellac-combo-300x360.jpg',
    originPrice: 15.5,
    priceNow: 12.95,
    popularity: 85,
    createdAt: '2024-01-01',
  },
  {
    productName: 'Gelish – Top and Base Coat Combo',
    category: 'GEL POLISH BASE COATS',
    img: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2017/05/81AijtuhAL._SY355_-300x355.jpg',
    originPrice: 30.0,
    priceNow: 19.99,
    popularity: 92,
    createdAt: '2024-01-15',
  },
  {
    productName: 'DND DC Gel Base Coat – 500ml',
    category: 'GEL POLISH BASE COATS',
    img: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/09/DND-DC-Gel-Base-Coat-–-500ml--300x360.jpg',
    originPrice: 24.0,
    priceNow: 18.0,
    popularity: 78,
    createdAt: '2023-12-10',
  },
  {
    productName: 'DND DC Gel Top Coat No Cleanser – 500ml',
    category: 'GEL POLISH TOP COATS',
    img: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/09/DC-900-500ml-300x360.png',
    originPrice: 12.0,
    priceNow: 10.5,
    popularity: 95,
    createdAt: '2024-02-01',
  },
];

const ALL_PRODUCTS: Product[] = Array.from({ length: 100 }, (_, i) => {
  const baseProduct = BASE_PRODUCTS[i % BASE_PRODUCTS.length];
  const fullProductName = `${baseProduct!.productName} #${i + 1}`;
  const productSlug = fullProductName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  return {
    ...baseProduct!,
    id: `${i + 1}`,
    productName: fullProductName,
    link: `/product/${productSlug}`,
  };
});

export default function SubCategoryView() {
  const params = useParams();
  const slug = (params?.slug as string) || '';
  const subslug = (params?.subslug as string) || '';

  const [sortBy, setSortBy] = useState('menu_order');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedBrand, setSelectedBrand] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [selectedPrice, setSelectedPrice] = useState<string | null>(null);
  const [isMoreFiltersOpen, setIsMoreFiltersOpen] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState<AdvancedFilters>({
    finishes: [],
    sizes: [],
    inStockOnly: false,
  });

  const itemsPerPage = 25;

  const categoryTitle = slug.replace(/-/g, ' ').toUpperCase();
  const subCategoryTitle = subslug.replace(/-/g, ' ').toUpperCase();

  const sortedProducts = useMemo(() => {
    const productsCopy = [...ALL_PRODUCTS];
    switch (sortBy) {
      case 'price':
        return productsCopy.sort((a, b) => a.priceNow - b.priceNow);
      case 'price-desc':
        return productsCopy.sort((a, b) => b.priceNow - a.priceNow);
      case 'popularity':
        return productsCopy.sort((a, b) => b.popularity - a.popularity);
      case 'date':
        return productsCopy.sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
      default:
        return productsCopy;
    }
  }, [sortBy]);

  const currentProducts = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return sortedProducts.slice(startIndex, startIndex + itemsPerPage);
  }, [sortedProducts, currentPage]);

  const totalPages = Math.ceil(ALL_PRODUCTS.length / itemsPerPage);

  const renderPageButtons = () => {
    const buttons = [];
    for (let i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || (i >= currentPage - 1 && i <= currentPage + 1)) {
        buttons.push(
          <PaginationItem key={i}>
            <PaginationLink onClick={() => setCurrentPage(i)} isActive={currentPage === i}>
              {i}
            </PaginationLink>
          </PaginationItem>,
        );
      } else if (i === currentPage - 2 || i === currentPage + 2) {
        buttons.push(
          <PaginationItem key={i}>
            <PaginationEllipsis />
          </PaginationItem>,
        );
      }
    }
    return buttons;
  };

  return (
    <div className="relative min-h-screen pb-16 bg-[#fcfaf8]">
      {/* Hero Banner for Sub-Category */}
      <div className="relative w-full h-[200px] md:h-[280px] flex items-center justify-center overflow-hidden mb-8 md:mb-12 rounded-b-[2rem] md:rounded-b-[3rem] shadow-sm z-10">
        <Image
          src="https://images.unsplash.com/photo-1604902396830-aca29e19b067?q=80&w=2000&auto=format&fit=crop"
          alt={`${subCategoryTitle} Background`}
          fill
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-black/20" />
        <div className="absolute inset-0 bg-linear-to-t from-[#fcfaf8] via-transparent to-transparent" />

        <div className="relative z-10 text-center px-4 mt-4">
          <nav className="flex items-center justify-center gap-2 text-[9px] md:text-[10px] font-bold uppercase tracking-[0.2em] text-white/90 mb-4">
            <Link href="/" className="hover:text-primary-pink transition-colors">
              Home
            </Link>
            <ChevronRight size={10} />
            <Link
              href={`/product-category/${slug}`}
              className="hover:text-primary-pink transition-colors"
            >
              {categoryTitle}
            </Link>
            <ChevronRight size={10} />
            <span className="text-white">{subCategoryTitle}</span>
          </nav>
          <h1 className="text-3xl md:text-5xl lg:text-6xl font-black text-white uppercase tracking-tighter drop-shadow-md">
            {subCategoryTitle}
          </h1>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Toolbar */}
        <div className="flex flex-col gap-4 mb-8 bg-white p-4 rounded-xl border border-[#eaddcf]/50 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <p className="text-[10px] font-black text-primary-pink uppercase tracking-[0.2em]">
              <span className="text-zinc-400 mr-2">SHOWING</span>
              {(currentPage - 1) * itemsPerPage + 1}–
              {Math.min(currentPage * itemsPerPage, ALL_PRODUCTS.length)}
              <span className="text-zinc-400 mx-2">OF</span>
              {ALL_PRODUCTS.length} <span className="text-zinc-400 ml-1">RESULTS</span>
            </p>

            <div className="flex items-center gap-4">
              <div className="hidden md:flex items-center gap-2 pr-4 border-r border-zinc-100">
                <button className="p-2 text-primary-pink bg-primary-pink/5 rounded-full transition-colors">
                  <Grid2X2 size={16} />
                </button>
                <button className="p-2 text-zinc-400 hover:text-primary-pink transition-colors">
                  <List size={16} />
                </button>
              </div>
              <SortSelect value={sortBy} onSelect={setSortBy} />
            </div>
          </div>

          {/* Quick Filters Toolbar */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-zinc-100 w-full">
            <QuickFilterDropdown
              label="Brand"
              options={BRAND_OPTIONS}
              selectedValue={selectedBrand}
              onSelect={setSelectedBrand}
            />
            <QuickFilterDropdown
              label="Color"
              options={COLOR_OPTIONS}
              selectedValue={selectedColor}
              onSelect={setSelectedColor}
              isColorMode
            />
            <QuickFilterDropdown
              label="Price"
              options={PRICE_OPTIONS}
              selectedValue={selectedPrice}
              onSelect={setSelectedPrice}
            />

            <button
              onClick={() => setIsMoreFiltersOpen(true)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition-all shadow-sm
                ${
                  advancedFilters.finishes.length > 0 ||
                  advancedFilters.sizes.length > 0 ||
                  advancedFilters.inStockOnly
                    ? 'border-zinc-900 bg-zinc-900 text-white hover:bg-zinc-800'
                    : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 hover:border-zinc-300'
                }
              `}
            >
              <SlidersHorizontal
                size={14}
                className={
                  advancedFilters.finishes.length > 0 ||
                  advancedFilters.sizes.length > 0 ||
                  advancedFilters.inStockOnly
                    ? 'text-zinc-300'
                    : 'text-zinc-500'
                }
              />
              Filters
              {(advancedFilters.finishes.length > 0 ||
                advancedFilters.sizes.length > 0 ||
                advancedFilters.inStockOnly) && (
                <span className="ml-1 bg-white text-zinc-900 w-4 h-4 flex items-center justify-center rounded-full text-[10px] font-bold">
                  {(advancedFilters.finishes.length > 0 ? 1 : 0) +
                    (advancedFilters.sizes.length > 0 ? 1 : 0) +
                    (advancedFilters.inStockOnly ? 1 : 0)}
                </span>
              )}
            </button>

            {(selectedBrand ||
              selectedColor ||
              selectedPrice ||
              advancedFilters.finishes.length > 0 ||
              advancedFilters.sizes.length > 0 ||
              advancedFilters.inStockOnly) && (
              <button
                onClick={() => {
                  setSelectedBrand(null);
                  setSelectedColor(null);
                  setSelectedPrice(null);
                  setAdvancedFilters({ finishes: [], sizes: [], inStockOnly: false });
                }}
                className="text-[11px] font-semibold text-zinc-500 hover:text-zinc-900 ml-2 whitespace-nowrap transition-colors"
              >
                Clear all
              </button>
            )}
          </div>
        </div>

        <MoreFiltersSidebar
          isOpen={isMoreFiltersOpen}
          onClose={() => setIsMoreFiltersOpen(false)}
          initialFilters={advancedFilters}
          onApply={(filters) => setAdvancedFilters(filters)}
        />

        {/* Product Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-x-4 md:gap-y-8">
          {currentProducts.map((product) => (
            <ProductCardItem key={product.id} product={product} />
          ))}
        </div>

        {/* Pagination */}
        <div className="mt-16 flex flex-col items-center gap-4 pt-12 border-t border-[#eaddcf]/50">
          <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
            Page {currentPage} of {totalPages}
          </p>
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className={currentPage === 1 ? 'opacity-30 cursor-not-allowed' : ''}
                />
              </PaginationItem>

              {renderPageButtons()}

              <PaginationItem>
                <PaginationNext
                  onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                  className={currentPage === totalPages ? 'opacity-30 cursor-not-allowed' : ''}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      </div>
    </div>
  );
}
