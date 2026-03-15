'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import HighlightCategory from '@/app/views/home/components/HighlightCategory';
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
}

const BRANDS = [
  {
    name: 'China Glaze Nail Polish',
    image: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/08/70527-1-247x296.jpg',
    count: 2,
  },
  {
    name: 'CND Creative Play',
    image:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/08/CNDPLY404-4-247x296.jpg',
  },
  {
    name: 'CND Vinynux Nail Polish',
    image: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/08/10112-1-300x360.jpg',
    count: 91,
  },
  {
    name: 'Essie Nail Polish',
    image:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/08/Fifth_Avenue-1-300x350.jpg',
    count: 4,
  },
  {
    name: 'OPI Infinite Shine 2',
    image:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/09/ISL10_Relentless_Ruby_500x500-300x360.jpg',
    count: 41,
  },
  {
    name: 'OPI Nail Polish',
    image:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/08/OPIPA11-2-600x600-300x360.jpg',
    count: 226,
  },
];

const ESSENTIALS = [
  {
    name: 'Nail Polish Base Coats',
    image: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/08/10112-1-300x360.jpg',
  },
  {
    name: 'Nail Polish Top Coats',
    image:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/08/Fifth_Avenue-1-300x350.jpg',
  },
];

const BASE_PRODUCTS: Omit<Product, 'id' | 'link'>[] = [
  {
    productName: 'CND Shellac – Base Coat 12.5ml & Top Coat 15ml COMBO',
    category: 'CND Shellac Essentials',
    img: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/09/shellac-combo-300x360.jpg',
    originPrice: 15.5,
    priceNow: 12.95,
  },
  {
    productName: 'Gelish – Top and Base Coat Combo',
    category: 'GEL POLISH BASE COATS',
    img: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2017/05/81AijtuhAL._SY355_-300x355.jpg',
    originPrice: 30.0,
    priceNow: 19.99,
  },
  {
    productName: 'DND DC Gel Base Coat – 500ml',
    category: 'GEL POLISH BASE COATS',
    img: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/09/DND-DC-Gel-Base-Coat-–-500ml--300x360.jpg',
    originPrice: 24.0,
    priceNow: 18.0,
  },
  {
    productName: 'DND DC Gel Top Coat No Cleanser – 500ml',
    category: 'GEL POLISH TOP COATS',
    img: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/09/DC-900-500ml-300x360.png',
    originPrice: 12.0,
    priceNow: 10.5,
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

export default function CategoryView() {
  const params = useParams();
  const slug = (params?.slug as string) || '';
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 25;

  const categoryTitle = slug.replace(/-/g, ' ').toUpperCase();

  const currentProducts = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return ALL_PRODUCTS.slice(startIndex, startIndex + itemsPerPage);
  }, [currentPage]);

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
    <div className="grid grid-cols-1 gap-y-12 pb-8">
      {/* Brands Section */}
      <section className="grid grid-cols-1 gap-1">
        <div className="w-full">
          <div className="flex items-center gap-6 mb-1 pt-0">
            <h2 className="text-base uppercase tracking-[0.2em] font-black text-zinc-900 leading-none">
              {categoryTitle} BY BRAND
            </h2>
          </div>
        </div>

        <HighlightCategory
          items={BRANDS.map((brand) => ({
            ...brand,
            href: `/product-category/${slug}/${brand.name.toLowerCase().replace(/\s+/g, '-')}`,
          }))}
          backgroundColor="bg-white"
          className="py-0"
          gridCols={6}
        />
      </section>

      {/* Essentials Section */}
      <section className="grid grid-cols-1 gap-1">
        <div className="w-full">
          <div className="flex items-center gap-6 mb-1 pt-0">
            <h2 className="text-base uppercase tracking-[0.2em] font-black text-zinc-900 leading-none">
              {categoryTitle} BY BRAND
            </h2>
          </div>
        </div>

        <HighlightCategory
          items={ESSENTIALS.map((item) => ({
            ...item,
            href: `/product-category/${slug}/${item.name.toLowerCase().replace(/\s+/g, '-')}`,
          }))}
          backgroundColor="bg-white"
          className="py-0"
          gridCols={6}
        />

        {/* Toolbar: Result Count & Sorting */}
        <div className="w-full mt-12 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-[11px] font-black text-zinc-400 uppercase tracking-widest">
            Showing 1–25 of {ALL_PRODUCTS.length} results
          </p>
          <form className="flex items-center gap-2">
            <select
              name="orderby"
              className="bg-white border-2 border-zinc-100 text-[10px] font-black uppercase tracking-widest py-2.5 pl-4 pr-10 focus:outline-none focus:border-zinc-900 transition-colors appearance-none bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20fill%3D%22none%22%20viewBox%3D%220%200%2024%2024%22%20stroke%3D%22currentColor%22%3E%3Cpath%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%20stroke-width%3D%222%22%20d%3D%22M19%209l-7%207-7-7%22%20%2F%3E%3C%2Fsvg%3E')] bg-size-[1rem_1rem] bg-position-[right_0.75rem_center] bg-no-repeat cursor-pointer"
            >
              <option value="menu_order">Default sorting</option>
              <option value="popularity">Sort by popularity</option>
              <option value="date">Sort by latest</option>
              <option value="price">Sort by price: low to high</option>
              <option value="price-desc">Sort by price: high to low</option>
            </select>
          </form>
        </div>

        {/* Divider */}
        <div className="w-full mt-4 mb-0">
          <div className="border-t-2 border-zinc-300"></div>
        </div>

        <div className="w-full mt-0">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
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

                <div className="p-3 flex flex-col grow text-left">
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
                      className="mt-4 w-full"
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

          <div className="mt-12 flex flex-col items-center gap-4 border-t border-zinc-100 pt-12">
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
      </section>
    </div>
  );
}
