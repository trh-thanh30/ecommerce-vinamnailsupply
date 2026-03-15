'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import {
  SlidersHorizontal,
  ChevronDown,
  LayoutGrid,
  Sparkles,
  ShoppingBag,
  Eye,
} from 'lucide-react';
import HighlightCategory from '@/app/views/home/components/HighlightCategory';
import SectionDivider from '@/app/components/ui/SectionDivider';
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
import PreviewProduct from '@/app/components/ui/PreviewProduct';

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
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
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
    <div className="relative min-h-screen pb-16 bg-[#fcfaf8]">
      {/* Subtle Page Texture */}
      <div className="fixed inset-0 pointer-events-none z-0 opacity-[0.02]">
        <div className="w-full h-full bg-[url('https://www.transparenttextures.com/patterns/clean-textile.png')]"></div>
      </div>

      {/* Gorgeous Hero Banner for Category */}
      <div className="relative w-full h-[280px] md:h-[380px] flex items-center justify-center overflow-hidden mb-12 rounded-b-[2.5rem] md:rounded-b-[4rem] shadow-sm z-10">
        <Image
          src="https://images.unsplash.com/photo-1522337660859-02fbefca4702?q=80&w=2069&auto=format&fit=crop"
          alt={`${categoryTitle} Background`}
          fill
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-emerald/10 mix-blend-multiply" />
        <div className="absolute inset-0 bg-linear-to-t from-[#fcfaf8] via-[#fcfaf8]/40 to-transparent" />

        <div className="relative z-10 text-center px-4 mt-8">
          <span className="inline-block py-1.5 px-6 bg-white/40 backdrop-blur-md border border-white/50 text-emerald font-black text-[10px] uppercase tracking-[0.3em] mb-4 rounded-full shadow-sm">
            Premium Collection
          </span>
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-black text-emerald uppercase tracking-tighter drop-shadow-sm">
            {categoryTitle}
          </h1>
        </div>
      </div>

      <div className="relative z-10">
        <SectionDivider title={`${categoryTitle} BY BRAND`} icon={LayoutGrid} />

        <HighlightCategory
          items={BRANDS.map((brand) => ({
            ...brand,
            href: `/product-category/${slug}/${brand.name.toLowerCase().replace(/\s+/g, '-')}`,
          }))}
          backgroundColor="transparent"
          className="py-0 mb-4 md:mb-8"
          gridCols={6}
          textAlign="center"
        />

        <SectionDivider title="CORE ESSENTIALS" icon={Sparkles} />

        <HighlightCategory
          items={ESSENTIALS.map((item) => ({
            ...item,
            href: `/product-category/${slug}/${item.name.toLowerCase().replace(/\s+/g, '-')}`,
          }))}
          backgroundColor="transparent"
          className="py-0 mb-4 md:mb-8"
          gridCols={6}
          textAlign="center"
        />

        <SectionDivider title="ALL PRODUCTS" icon={ShoppingBag} />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Simple & Clean Filter/Sort Bar */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 mb-6">
            <p className="text-[11px] font-black text-primary-pink uppercase tracking-[0.2em]">
              <span className="text-zinc-400 mr-2">SHOWING</span>
              {(currentPage - 1) * itemsPerPage + 1}–
              {Math.min(currentPage * itemsPerPage, ALL_PRODUCTS.length)}
              <span className="text-zinc-400 mx-2">OF</span>
              {ALL_PRODUCTS.length} <span className="text-zinc-400 ml-1">RESULTS</span>
            </p>

            <div className="flex items-center gap-3 w-full md:w-auto">
              <button className="flex-1 md:flex-none flex items-center justify-center gap-2 px-5 py-2 border border-[#eaddcf] text-emerald hover:text-primary-pink hover:border-primary-pink transition-all rounded-full text-[10px] font-black uppercase tracking-widest shadow-sm bg-white">
                <SlidersHorizontal size={14} />
                <span>Filters</span>
              </button>

              <div className="relative group flex-1 md:flex-none">
                <select
                  name="orderby"
                  className="w-full bg-white border border-[#eaddcf] text-emerald group-hover:text-primary-pink group-hover:border-primary-pink text-[10px] font-black uppercase tracking-widest py-2 pl-4 pr-10 rounded-full appearance-none outline-none transition-colors cursor-pointer shadow-sm"
                >
                  <option value="menu_order">Default sorting</option>
                  <option value="popularity">Sort by popularity</option>
                  <option value="date">Sort by latest</option>
                  <option value="price">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                </select>
                <ChevronDown
                  size={14}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-emerald group-hover:text-primary-pink pointer-events-none transition-colors"
                />
              </div>
            </div>
          </div>

          {/* Product Grid matching home page ProductCard styling - Gap changed to gap-4 */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {currentProducts.map((product) => (
              <div
                key={product.id}
                className="group bg-white border border-[#eaddcf] hover:shadow-2xl transition-all duration-500 flex flex-col h-full relative shadow-sm overflow-hidden text-center"
              >
                {product.originPrice > product.priceNow && <SaleBtn />}

                <div className="relative block overflow-hidden aspect-4/5 bg-[#fff9f3] border-b border-[#eaddcf]/30">
                  <Link href={product.link}>
                    <Image
                      src={product.img}
                      alt={product.productName}
                      fill
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-in-out"
                    />
                  </Link>

                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setSelectedProduct(product);
                      setIsPreviewOpen(true);
                    }}
                    className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 bg-white/95 text-zinc-800 px-10 py-2.5 rounded-full shadow-xl opacity-0 translate-y-4 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-500 hover:bg-primary-pink hover:text-white border border-[#eaddcf]/30 font-bold text-[9px] uppercase tracking-[0.25em] hidden md:flex items-center gap-3 whitespace-nowrap"
                  >
                    <Eye size={14} />
                    Quick View
                  </button>

                  <div className="absolute top-3 right-3 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 scale-90 group-hover:scale-100">
                    <AddToWishlistButton
                      product={{
                        id: product.id,
                        name: product.productName,
                        price: product.priceNow,
                        image: product.img,
                      }}
                      variant="minimal"
                      className="bg-white/90 backdrop-blur-sm rounded-full shadow-md text-primary-pink hover:bg-primary-pink hover:text-white transition-all duration-300"
                    />
                  </div>
                </div>

                <div className="p-4 md:p-5 flex flex-col grow relative">
                  <span className="text-[9px] font-black text-primary-pink mb-1.5 uppercase tracking-[0.2em] transition-colors duration-300">
                    {product.category}
                  </span>

                  <Link href={product.link} className="block mb-3">
                    <h3 className="text-[12px] md:text-[14px] font-bold text-emerald group-hover:text-primary-pink line-clamp-2 min-h-[36px] md:min-h-[40px] uppercase tracking-wide leading-tight transition-colors duration-300">
                      {product.productName}
                    </h3>
                  </Link>

                  <div className="mt-auto pt-2 border-t border-[#eaddcf]/30">
                    <div className="relative h-12 overflow-hidden">
                      <div className="absolute inset-0 flex items-center justify-center transition-all duration-500 group-hover:-translate-y-full group-hover:opacity-0">
                        <div className="flex items-baseline justify-center gap-x-2 md:gap-x-3">
                          {product.originPrice > product.priceNow && (
                            <span className="text-[10px] md:text-[12px] text-emerald/30 line-through font-bold">
                              £{product.originPrice.toFixed(2)}
                            </span>
                          )}
                          <span className="text-[18px] md:text-[20px] font-black text-emerald whitespace-nowrap tracking-tighter leading-none">
                            £{product.priceNow.toFixed(2)}
                          </span>
                          <span className="text-[8px] font-black text-emerald/30 uppercase tracking-tighter whitespace-nowrap">
                            inc. VAT
                          </span>
                        </div>
                      </div>

                      <div className="hidden md:flex absolute inset-0 translate-y-full group-hover:translate-y-0 transition-all duration-500 items-center justify-center">
                        <AddToBasketButton
                          product={{
                            id: product.id,
                            name: product.productName,
                            price: product.priceNow,
                            image: product.img,
                          }}
                          variant="outline"
                          className="w-full h-10 text-[11px] font-bold shadow-sm"
                        />
                      </div>

                      <div className="md:hidden absolute inset-0 flex items-center justify-center">
                        <div className="flex items-baseline justify-center gap-x-2">
                          <span className="text-[16px] font-black text-emerald">
                            £{product.priceNow.toFixed(2)}
                          </span>
                          <AddToBasketButton
                            product={{
                              id: product.id,
                              name: product.productName,
                              price: product.priceNow,
                              image: product.img,
                            }}
                            variant="minimal"
                            className="p-0 text-primary-pink"
                            showIcon
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <PreviewProduct
            isOpen={isPreviewOpen}
            onClose={() => setIsPreviewOpen(false)}
            product={selectedProduct}
          />

          <div className="mt-16 flex flex-col items-center gap-4 pt-12">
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
    </div>
  );
}
