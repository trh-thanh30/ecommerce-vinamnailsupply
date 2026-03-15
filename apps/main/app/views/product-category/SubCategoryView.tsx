'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import { ChevronRight, Grid2X2, List } from 'lucide-react';
import ProductSort, { SortType } from '@/app/product-category/components/ProductSort';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/app/components/ui/Pagination-Shadcn';
import SaleBtn from '@/app/components/ui/SaleBtn';
import AddToBasketButton from '@/app/components/products/AddToBasketButton';
import AddToWishlistButton from '@/app/components/products/AddToWishlistButton';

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

  const [sortBy, setSortBy] = useState<SortType>('default');
  const [currentPage, setCurrentPage] = useState(1);

  const itemsPerPage = 25;

  const categoryTitle = slug.replace(/-/g, ' ').toUpperCase();
  const subCategoryTitle = subslug.replace(/-/g, ' ').toUpperCase();

  const sortedProducts = useMemo(() => {
    const productsCopy = [...ALL_PRODUCTS];
    switch (sortBy) {
      case 'price-low':
        return productsCopy.sort((a, b) => a.priceNow - b.priceNow);
      case 'price-high':
        return productsCopy.sort((a, b) => b.priceNow - a.priceNow);
      case 'popularity':
        return productsCopy.sort((a, b) => b.popularity - a.popularity);
      case 'latest':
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
    <div className="space-y-10">
      {/* Breadcrumbs */}
      <nav className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
        <Link href="/" className="hover:text-pink-500 transition-colors">
          Home
        </Link>
        <ChevronRight size={10} />
        <Link href={`/product-category/${slug}`} className="hover:text-pink-500 transition-colors">
          {categoryTitle}
        </Link>
        <ChevronRight size={10} />
        <span className="text-zinc-900">{subCategoryTitle}</span>
      </nav>

      {/* Header with Pink Line */}
      <div className="flex items-center gap-4 border-b border-zinc-100 pb-8">
        <div className="h-8 w-1.5 bg-pink-500 rounded-full" />
        <h1 className="text-3xl font-black text-zinc-900 uppercase tracking-[0.1em]">
          {subCategoryTitle}
        </h1>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
          Showing {(currentPage - 1) * itemsPerPage + 1}–
          {Math.min(currentPage * itemsPerPage, ALL_PRODUCTS.length)} of {ALL_PRODUCTS.length}{' '}
          results
        </p>

        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <button className="p-1.5 text-pink-500 bg-pink-50 rounded">
              <Grid2X2 size={16} />
            </button>
            <button className="p-1.5 text-zinc-400 hover:text-zinc-600 transition-colors">
              <List size={16} />
            </button>
          </div>

          <ProductSort sortBy={sortBy} onSortChange={setSortBy} />
        </div>
      </div>

      {/* Product Grid - 5 columns refined for professional boutique look */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-y-10">
        {currentProducts.map((product) => (
          <div
            key={product.id}
            className="group bg-white border border-zinc-100 hover:border-zinc-300 transition-all duration-300 flex flex-col h-full relative"
          >
            {product.originPrice > product.priceNow && <SaleBtn />}

            <Link
              href={product.link}
              className="relative block overflow-hidden aspect-square bg-zinc-50"
            >
              <Image
                src={product.img}
                alt={product.productName}
                fill
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />

              {/* Floating Wishlist Button */}
              <div className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <AddToWishlistButton
                  product={{
                    id: product.id,
                    name: product.productName,
                    price: product.priceNow,
                    image: product.img,
                  }}
                  variant="minimal"
                  className="bg-white/80 backdrop-blur-sm rounded-full shadow-sm"
                />
              </div>
            </Link>

            <div className="p-3 flex flex-col flex-grow text-left">
              <span className="text-[9px] font-bold text-pink-500 mb-1.5 uppercase tracking-widest leading-none">
                {product.category}
              </span>

              <Link
                href={product.link}
                className="hover:text-pink-500 transition-colors duration-200 block mb-3"
              >
                <h3 className="text-[11px] font-black text-zinc-900 line-clamp-3 min-h-[42px] uppercase tracking-tight leading-[1.3]">
                  {product.productName}
                </h3>
              </Link>

              <div className="mt-auto pt-3 border-t border-zinc-50">
                <div className="flex items-baseline justify-center gap-1.5">
                  <span className="text-[14px] font-black text-zinc-900">
                    £{product.priceNow.toFixed(2)}
                  </span>
                  <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">
                    inc VAT
                  </span>
                </div>
                <AddToBasketButton
                  variant="outline"
                  className="mt-4 w-full h-9 font-bold rounded-none"
                  product={{
                    id: product.id,
                    name: product.productName,
                    price: product.priceNow,
                    image: product.img,
                  }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination */}
      <div className="pt-12 flex flex-col items-center gap-4 border-t border-zinc-100">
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
  );
}
