'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import { ChevronRight, SlidersHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';
import SortSelect from '@/app/components/ui/SortSelect';
import QuickFilterDropdown from '@/app/components/ui/QuickFilterDropdown';
import MoreFiltersSidebar, { AdvancedFilters } from '@/app/components/ui/MoreFiltersSidebar';
import ViewAsSelector from '@/app/components/ui/ViewAsSelector';
import ItemsPerPageSelector from '@/app/components/ui/ItemsPerPageSelector';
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
  description?: string;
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
    description:
      'THE HARDEST PART IS CHOOSING WHICH TIPS YOU WANT TO GO WITH? FOUR OF THE SIZES ARE SCULPTED and 10 are Natural! CHOOSE YOUR CHOICE OF TIPS 600 PCS 14 SIZES AND HALF SIZES INLCUDED ULTRA THIN CUTICLE EDGE',
  },
  {
    productName: 'Gelish – Top and Base Coat Combo',
    category: 'GEL POLISH BASE COATS',
    img: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2017/05/81AijtuhAL._SY355_-300x355.jpg',
    originPrice: 30.0,
    priceNow: 19.99,
    popularity: 92,
    createdAt: '2024-01-15',
    description:
      "Create your custom 8 piece bundle. Choose any 8 out of our 48 stunning shades crafted with a brand-new formula that's TPO free and HEMA free for a safer, cleaner application.",
  },
  {
    productName: 'DND DC Gel Base Coat – 500ml',
    category: 'GEL POLISH BASE COATS',
    img: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/09/DND-DC-Gel-Base-Coat-–-500ml--300x360.jpg',
    originPrice: 24.0,
    priceNow: 18.0,
    popularity: 78,
    createdAt: '2023-12-10',
    description:
      'The ultimate 4-piece top coat gel polish collection. Designed to finish your manicure with style and durability.',
  },
  {
    productName: 'DND DC Gel Top Coat No Cleanser – 500ml',
    category: 'GEL POLISH TOP COATS',
    img: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/09/DC-900-500ml-300x360.png',
    originPrice: 12.0,
    priceNow: 10.5,
    popularity: 95,
    createdAt: '2024-02-01',
    description:
      'High quality gel top coat for a long-lasting and super shiny finish. No cleansing needed after curing.',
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

  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [gridCols, setGridCols] = useState(3);

  React.useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setGridCols(2);
    }
  }, []);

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
  }, [sortedProducts, currentPage, itemsPerPage]);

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
      <div className="relative w-full h-[200px] md:h-[280px] flex items-center justify-center overflow-hidden mb-8 md:mb-12 rounded-b-4xl md:rounded-b-[3rem] shadow-sm z-10">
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
        {/* New Shopify-style Box Toolbar */}
        <div className="bg-white border border-[#eaddcf]/60 rounded-2xl shadow-sm mb-8">
          {/* Top Row: Showing & Display Controls */}
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-5 md:px-8 md:py-5">
            <p className="text-[11px] font-black text-primary-pink uppercase tracking-[0.2em] w-full md:w-auto text-center md:text-left">
              <span className="text-zinc-400 mr-2">SHOWING</span>
              {(currentPage - 1) * itemsPerPage + 1}–
              {Math.min(currentPage * itemsPerPage, ALL_PRODUCTS.length)}
              <span className="text-zinc-400 mx-2">OF</span>
              {ALL_PRODUCTS.length} <span className="text-zinc-400 ml-1">RESULTS</span>
            </p>
            <div className="w-full md:w-auto overflow-visible">
              {/* Desktop Controls */}
              <div className="hidden md:flex items-center justify-end gap-4 min-w-max pb-2 md:pb-0">
                <ViewAsSelector current={gridCols} onChange={setGridCols} />
                <div className="h-6 w-px bg-zinc-200" />
                <ItemsPerPageSelector value={itemsPerPage} onChange={setItemsPerPage} />
                <div className="h-6 w-px bg-zinc-200" />
                <SortSelect value={sortBy} onSelect={setSortBy} />
              </div>

              {/* Mobile Controls */}
              <div className="flex md:hidden items-center justify-between w-full pb-2">
                <button
                  onClick={() => setIsMoreFiltersOpen(true)}
                  className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-zinc-800 bg-white px-3 py-1.5 rounded-full border border-zinc-200 shadow-sm"
                >
                  <SlidersHorizontal size={14} />
                  Filter
                </button>

                <ViewAsSelector current={gridCols} onChange={setGridCols} />

                <SortSelect value={sortBy} onSelect={setSortBy} />
              </div>
            </div>
          </div>

          {/* Separator Line */}
          <div className="h-px bg-[#eaddcf]/40 mx-5 md:mx-8 hidden md:block" />

          {/* Bottom Row: Quick Filters */}
          <div className="hidden md:flex flex-wrap items-center gap-2 p-5 md:px-8 md:py-5">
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
              className={`hidden md:inline-flex items-center justify-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold shadow-sm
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
        <div
          className={cn(
            'grid gap-4 w-full',
            gridCols === 1
              ? 'grid-cols-1'
              : gridCols === 2
                ? 'grid-cols-2'
                : gridCols === 3
                  ? 'grid-cols-2 md:grid-cols-3'
                  : gridCols === 4
                    ? 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4'
                    : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5',
          )}
        >
          {currentProducts.map((product) => (
            <ProductCardItem
              key={product.id}
              product={product}
              variant={gridCols === 1 ? 'list' : 'default'}
              className={gridCols === 1 ? 'max-w-full' : ''}
            />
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
