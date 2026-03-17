'use client';

import React, { useState } from 'react';
import SaleBtn from '../ui/SaleBtn';
import AddToBasketButton from './AddToBasketButton';
import { Eye } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import PreviewProduct from '../ui/PreviewProduct';
import AddToWishlistButton from './AddToWishlistButton';
import { cn } from '@/lib/utils';

export interface ProductData {
  id: string;
  img: string;
  hoverImg?: string;
  link: string;
  productName: string;
  category: string;
  originPrice: number;
  priceNow: number;
  isNew?: boolean;
  description?: string;
}

export type ProductCardVariant = 'default' | 'simple' | 'new' | 'list';

export interface ProductCardItemProps {
  product: ProductData;
  variant?: ProductCardVariant;
  className?: string;
}

const generateLink = (id: string, name: string) => {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return `/product/${slug}`;
};

const DUMMY_PRODUCTS: ProductData[] = [
  {
    id: '1',
    productName: 'CND Shellac – COMBO',
    category: 'CND Shellac Essentials',
    img: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/09/shellac-combo-300x360.jpg',
    originPrice: 15.5,
    priceNow: 12.95,
    link: generateLink('1', 'CND Shellac – Base Coat 12.5ml & Top Coat 15ml COMBO'),
  },
  {
    id: '2',
    productName: 'Gelish – Top and Base Coat Combo',
    category: 'GEL POLISH BASE COATS',
    img: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2017/05/81AijtuhAL._SY355_-300x355.jpg',
    originPrice: 30.0,
    priceNow: 19.99,
    link: generateLink('2', 'Gelish – Top and Base Coat Combo'),
  },
  {
    id: '3',
    productName: 'DND DC Gel Base Coat – 500ml',
    category: 'GEL POLISH BASE COATS',
    img: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/09/DND-DC-Gel-Base-Coat-–-500ml--300x360.jpg',
    originPrice: 24.0,
    priceNow: 18.0,
    link: generateLink('3', 'DND DC Gel Base Coat – 500ml'),
  },
  {
    id: '4',
    productName: 'DND DC Gel Top Coat No Cleanser – 500ml',
    category: 'GEL POLISH TOP COATS',
    img: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/09/DC-900-500ml-300x360.png',
    originPrice: 12.0,
    priceNow: 10.5,
    link: generateLink('4', 'DND DC Gel Top Coat No Cleanser – 500ml'),
  },
  {
    id: '5',
    productName: 'DND Latex Gloves - 10 Boxes',
    category: 'Hygiene & Safety',
    img: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/11/dnd-glovebox-1-300x360.jpg',
    originPrice: 45.0,
    priceNow: 39.0,
    link: generateLink('5', 'DND Latex Gloves - 10 Boxes'),
  },
];

export function ProductCardItem({
  product,
  variant = 'default',
  className = '',
}: ProductCardItemProps) {
  const { id, img, link, productName, category, originPrice, priceNow, isNew, description } =
    product;
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  if (variant === 'list') {
    return (
      <div
        className={cn(
          'group bg-transparent border-b border-[#eaddcf] flex flex-col md:flex-row w-full h-auto py-10 md:py-14 last:border-0',
          className,
        )}
      >
        <div className="relative w-full md:w-[280px] aspect-square shrink-0 overflow-hidden bg-[#fff9f3] mb-6 md:mb-0">
          <Link href={link} className="block w-full h-full">
            <Image
              src={img}
              alt={productName}
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-700 ease-in-out"
            />
          </Link>
          <div className="absolute top-3 left-3 z-10 flex flex-col gap-2">
            {isNew && <SaleBtn text="NEW" className="relative! top-0! left-0!" />}
            {originPrice > priceNow && <SaleBtn className="relative! top-0! left-0!" />}
          </div>
        </div>

        <div className="flex-1 md:pl-12 flex flex-col justify-start text-left">
          <Link href={link} className="block mb-3">
            <h3 className="text-[16px] md:text-[18px] font-bold text-emerald group-hover:text-primary-pink uppercase tracking-tight leading-tight transition-colors">
              {productName}
            </h3>
          </Link>

          {description && (
            <p className="text-[14px] text-zinc-500 mb-8 font-medium leading-relaxed max-w-3xl">
              {description}
            </p>
          )}

          <div className="flex flex-col gap-6 mt-auto">
            <div className="flex items-baseline gap-2">
              <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-widest">
                From
              </span>
              <span className="text-2xl font-black text-emerald">£{priceNow.toFixed(2)}</span>
              {originPrice > priceNow && (
                <span className="text-sm text-zinc-300 line-through font-bold">
                  £{originPrice.toFixed(2)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-4">
              <AddToBasketButton
                product={{ id, name: productName, price: priceNow, image: img }}
                variant="solid"
                className="w-full md:w-52 bg-emerald hover:bg-emerald/90 text-white rounded-none py-3 h-12 text-[12px] font-black uppercase tracking-[0.2em]"
              />
              <AddToWishlistButton
                product={{ id, name: productName, price: priceNow, image: img }}
                variant="minimal"
                className="w-12 h-12 border border-[#eaddcf] rounded-none hover:bg-zinc-50 transition-colors"
              />
            </div>
          </div>
        </div>
        <PreviewProduct
          isOpen={isPreviewOpen}
          onClose={() => setIsPreviewOpen(false)}
          product={product}
        />
      </div>
    );
  }

  if (variant === 'new') {
    return (
      <div
        className={`group bg-white border border-gray-100 rounded-xl overflow-hidden hover:shadow-lg transition-all duration-300 flex flex-col h-full relative ${className}`}
      >
        {isNew && <SaleBtn text="NEW" />}

        {/* Wishlist Button - Visible on mobile, hover on desktop */}
        <div className="absolute top-3 right-3 z-10 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-all duration-300 md:scale-90 md:group-hover:scale-100">
          <AddToWishlistButton
            product={{ id, name: productName, price: priceNow, image: img }}
            variant="minimal"
            className="bg-white/90 backdrop-blur-sm rounded-full shadow-md text-primary-pink hover:bg-primary-pink hover:text-white transition-all duration-300"
          />
        </div>

        <div className="relative block overflow-hidden aspect-square bg-zinc-50">
          <Link href={link} className="block w-full h-full relative group">
            <Image
              src={img}
              alt={productName}
              fill
              className={`object-cover transition-all duration-500 ${product.hoverImg ? 'group-hover:opacity-0 group-hover:scale-105' : 'group-hover:scale-105'}`}
            />
            {product.hoverImg && (
              <Image
                src={product.hoverImg}
                alt={`${productName} hover`}
                fill
                className="absolute inset-0 object-cover opacity-0 transition-all duration-500 group-hover:opacity-100 scale-110 group-hover:scale-100"
              />
            )}
          </Link>
        </div>
        <div className="p-3 flex flex-col grow text-center">
          <span className="text-[10px] font-bold text-primary-pink/70 mb-1 uppercase tracking-widest transition-colors duration-300">
            {category}
          </span>
          <Link href={link} className="block mb-2">
            <h3 className="text-xs font-bold text-zinc-800 group-hover:text-primary-pink line-clamp-2 min-h-[32px] uppercase tracking-tight leading-tight transition-colors duration-300">
              {productName}
            </h3>
          </Link>
          <div className="mt-auto">
            <div className="flex items-baseline justify-center gap-x-2 mb-2">
              <span className="text-xl font-black text-zinc-900">£{priceNow.toFixed(2)}</span>
              <span className="text-[9px] font-bold text-zinc-400 uppercase">inc. VAT</span>
            </div>
            {/* Desktop Button */}
            <AddToBasketButton
              product={{ id, name: productName, price: priceNow, image: img }}
              variant="outline"
              className="hidden md:flex w-full py-2 text-[11px]"
            />
            {/* Mobile Button */}
            <AddToBasketButton
              product={{ id, name: productName, price: priceNow, image: img }}
              variant="solid"
              className="md:hidden w-full mt-2 rounded-none"
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex flex-col h-full w-full ${className}`}>
      <div className="group bg-white rounded-none border border-[#eaddcf] hover:shadow-2xl transition-all duration-500 flex flex-col grow relative shadow-sm overflow-hidden text-center">
        {/* Container cho badges - dùng flex-col để chúng tự xếp chồng */}
        <div className="absolute top-3 left-3 z-20 flex flex-col gap-2">
          {isNew && (
            <div className="relative h-7 w-20">
              <SaleBtn text="NEW" className="top-0! left-0!" />
            </div>
          )}
          {originPrice > priceNow && (
            <div className="relative h-7 w-20">
              <SaleBtn className="top-0! left-0!" />
            </div>
          )}
        </div>

        <div className="relative block overflow-hidden aspect-4/5 md:max-h-[480px] bg-[#fff9f3] border-b border-[#eaddcf]/30">
          <Link href={link}>
            <Image
              src={img}
              alt={productName}
              width={300}
              height={360}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-in-out"
            />
          </Link>

          {variant !== 'simple' && (
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsPreviewOpen(true);
              }}
              className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 bg-white/95 text-zinc-800 px-10 py-2.5 rounded-full shadow-xl opacity-0 translate-y-4 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-500 hover:bg-primary-pink hover:text-white border border-[#eaddcf]/30 font-bold text-[10px] md:text-xs uppercase tracking-widest hidden md:flex items-center gap-3 whitespace-nowrap"
            >
              <Eye size={14} />
              Quick View
            </button>
          )}

          {variant !== 'simple' && (
            <div className="absolute top-3 right-3 z-10 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-all duration-300 md:scale-90 md:group-hover:scale-100">
              <AddToWishlistButton
                product={{
                  id,
                  name: productName,
                  price: priceNow,
                  image: img,
                }}
                variant="minimal"
                className="bg-white/90 backdrop-blur-sm rounded-full shadow-md text-primary-pink hover:bg-primary-pink hover:text-white transition-all duration-300"
              />
            </div>
          )}
        </div>

        <div className="p-4 md:p-5 flex flex-col grow relative">
          <span className="text-xs font-black text-primary-pink mb-1.5 uppercase tracking-wider transition-colors duration-300">
            {category}
          </span>
          <Link href={link} className="block mb-3">
            <h3 className="text-sm md:text-base font-bold text-emerald group-hover:text-primary-pink line-clamp-2 min-h-[36px] md:min-h-[40px] uppercase tracking-wide leading-tight transition-colors duration-300">
              {productName}
            </h3>
          </Link>

          <div className="mt-auto pt-2">
            {/* ------------------------------------- */}
            {/* DESKTOP VARIANT (Hover to Add to Cart)*/}
            {/* ------------------------------------- */}
            <div className="hidden md:block relative h-12 overflow-hidden">
              <div className="absolute inset-0 flex items-center justify-center transition-all duration-500 group-hover:-translate-y-full group-hover:opacity-0">
                <div className="flex items-baseline justify-center gap-x-3">
                  {originPrice > priceNow && (
                    <span className="text-xs text-emerald/30 line-through font-bold">
                      £{originPrice.toFixed(2)}
                    </span>
                  )}
                  <span className="text-2xl font-black text-emerald whitespace-nowrap tracking-tighter leading-none">
                    £{priceNow.toFixed(2)}
                  </span>
                  <span className="text-[10px] font-black text-emerald/30 uppercase tracking-tighter whitespace-nowrap">
                    inc. VAT
                  </span>
                </div>
              </div>

              <div className="absolute inset-0 translate-y-full group-hover:translate-y-0 transition-all duration-500 flex items-center justify-center">
                <AddToBasketButton
                  product={{
                    id,
                    name: productName,
                    price: priceNow,
                    image: img,
                  }}
                  variant="outline"
                  className="w-full h-10 text-[11px] font-bold shadow-sm"
                />
              </div>
            </div>

            {/* ------------------------------------- */}
            {/* MOBILE VARIANT (Always visible)       */}
            {/* ------------------------------------- */}
            <div className="md:hidden flex flex-col gap-2">
              <div className="flex items-center justify-center gap-x-2">
                {originPrice > priceNow && (
                  <span className="text-[10px] text-emerald/40 line-through font-bold">
                    £{originPrice.toFixed(2)}
                  </span>
                )}
                <span className="text-lg font-black text-emerald leading-none">
                  £{priceNow.toFixed(2)}
                </span>
                <span className="text-[8px] font-black text-emerald/30 uppercase tracking-tighter">
                  inc. VAT
                </span>
              </div>
              <AddToBasketButton
                product={{
                  id,
                  name: productName,
                  price: priceNow,
                  image: img,
                }}
                variant="solid"
                className="w-full rounded-none"
              />
            </div>
          </div>
        </div>
      </div>

      <PreviewProduct
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        product={product}
      />
    </div>
  );
}

export default function ProductCard({
  products,
  variant = 'default',
}: {
  products?: ProductData[];
  variant?: ProductCardVariant;
}) {
  const displayProducts = products || DUMMY_PRODUCTS;

  return (
    <div className="w-full mb-12 md:mb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="hidden md:grid md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {displayProducts.map((product) => (
            <ProductCardItem key={product.id} product={product} variant={variant} />
          ))}
        </div>

        {/* Mobile Slider using CSS Scroll Snapping */}
        <div className="md:hidden relative group">
          <div
            className="grid grid-flow-col auto-cols-[75%] sm:auto-cols-[45%] overflow-x-auto snap-x snap-mandatory scrollbar-hide gap-3 py-4 px-4 -mx-4 scroll-smooth"
            style={{ WebkitOverflowScrolling: 'touch' }}
          >
            {displayProducts.map((product) => (
              <div key={product.id} className="snap-start h-full flex flex-col">
                <ProductCardItem product={product} variant={variant} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
