'use client';

import React, { useState, useCallback, useMemo } from 'react';
import SaleBtn from '../ui/SaleBtn';
import AddToBasketButton from './AddToBasketButton';
import { ChevronLeft, ChevronRight, Eye } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import PreviewProduct from '../ui/PreviewProduct';
import AddToWishlistButton from './AddToWishlistButton';

interface ProductData {
  id: string;
  img: string;
  link: string;
  productName: string;
  category: string;
  originPrice: number;
  priceNow: number;
  isNew?: boolean;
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

function CardItem(product: ProductData) {
  const { id, img, link, productName, category, originPrice, priceNow, isNew } = product;
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  return (
    <>
      <div className="group bg-white rounded-none border border-[#eaddcf] hover:shadow-2xl transition-all duration-500 flex flex-col h-full relative shadow-sm overflow-hidden text-center">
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

        <div className="relative block overflow-hidden aspect-4/5 bg-[#fff9f3] border-b border-[#eaddcf]/30">
          <Link href={link}>
            <Image
              src={img}
              alt={productName}
              width={300}
              height={360}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-in-out"
            />
          </Link>

          {/* QUICK VIEW BUTTON - Thuôn dài, sát đáy ảnh hơn (bottom-3) */}
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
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
                id,
                name: productName,
                price: priceNow,
                image: img,
              }}
              variant="minimal"
              className="bg-white/90 backdrop-blur-sm rounded-full shadow-md text-primary-pink hover:bg-primary-pink hover:text-white transition-all duration-300"
            />
          </div>
        </div>

        <div className="p-4 md:p-5 flex flex-col grow relative">
          <span className="text-[9px] font-black text-primary-pink mb-1.5 uppercase tracking-[0.2em] transition-colors duration-300">
            {category}
          </span>
          <Link href={link} className="block mb-3">
            <h3 className="text-[12px] md:text-[14px] font-bold text-emerald group-hover:text-primary-pink line-clamp-2 min-h-[36px] md:min-h-[40px] uppercase tracking-wide leading-tight transition-colors duration-300">
              {productName}
            </h3>
          </Link>

          <div className="mt-auto pt-2">
            <div className="relative h-12 overflow-hidden">
              <div className="absolute inset-0 flex items-center justify-center transition-all duration-500 group-hover:-translate-y-full group-hover:opacity-0">
                <div className="flex items-baseline justify-center gap-x-2 md:gap-x-3">
                  {originPrice > priceNow && (
                    <span className="text-[10px] md:text-[12px] text-emerald/30 line-through font-bold">
                      £{originPrice.toFixed(2)}
                    </span>
                  )}
                  <span className="text-[18px] md:text-[20px] font-black text-emerald whitespace-nowrap tracking-tighter leading-none">
                    £{priceNow.toFixed(2)}
                  </span>
                  <span className="text-[8px] font-black text-emerald/30 uppercase tracking-tighter whitespace-nowrap">
                    inc. VAT
                  </span>
                </div>
              </div>

              <div className="hidden md:flex absolute inset-0 translate-y-full group-hover:translate-y-0 transition-all duration-500 items-center justify-center">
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

              <div className="md:hidden absolute inset-0 flex items-center justify-center">
                <div className="flex items-baseline justify-center gap-x-2">
                  <span className="text-[16px] font-black text-emerald">
                    £{priceNow.toFixed(2)}
                  </span>
                  <AddToBasketButton
                    product={{
                      id,
                      name: productName,
                      price: priceNow,
                      image: img,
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

      <PreviewProduct
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        product={product}
      />
    </>
  );
}

export default function ProductCard({ products }: { products?: ProductData[] }) {
  const displayProducts = products || DUMMY_PRODUCTS;
  const totalSets = Math.ceil(displayProducts.length / 2);
  const [displayIndex, setDisplayIndex] = useState(1);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);

  const sets = useMemo(() => {
    const originalSets = [];
    for (let i = 0; i < displayProducts.length; i += 2) {
      originalSets.push(displayProducts.slice(i, i + 2));
    }
    return [originalSets[originalSets.length - 1], ...originalSets, originalSets[0]];
  }, [displayProducts]);

  const nextSlide = useCallback(() => {
    if (isTransitioning) return;
    setIsTransitioning(true);
    setDisplayIndex((prev) => prev + 1);
  }, [isTransitioning]);

  const prevSlide = useCallback(() => {
    if (isTransitioning) return;
    setIsTransitioning(true);
    setDisplayIndex((prev) => prev - 1);
  }, [isTransitioning]);

  const onTransitionEnd = () => {
    setIsTransitioning(false);
    if (displayIndex === 0) setDisplayIndex(totalSets);
    else if (displayIndex === totalSets + 1) setDisplayIndex(1);
  };

  const handleDragStart = (e: React.PointerEvent, clientX: number) => {
    if ((e.target as HTMLElement).closest('button')) return;

    setIsTransitioning(false);
    setIsDragging(true);
    setStartX(clientX);
    setDragOffset(0);

    if (displayIndex === 0) setDisplayIndex(totalSets);
    else if (displayIndex === totalSets + 1) setDisplayIndex(1);
  };

  const handleDragMove = (clientX: number) => {
    if (!isDragging) return;
    setDragOffset(clientX - startX);
  };

  const handleDragEnd = () => {
    if (!isDragging) return;
    setIsDragging(false);

    const threshold = 50;
    setIsTransitioning(true);

    if (dragOffset < -threshold) {
      nextSlide();
    } else if (dragOffset > threshold) {
      prevSlide();
    }
    setDragOffset(0);
  };

  return (
    <div className="w-full mb-12 md:mb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="hidden md:grid md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {displayProducts.map((product) => (
            <CardItem key={product.id} {...product} />
          ))}
        </div>

        {/* Mobile Infinite Slider */}
        <div
          className="md:hidden relative overflow-visible select-none touch-pan-y"
          onPointerDown={(e) => handleDragStart(e, e.clientX)}
          onPointerMove={(e) => handleDragMove(e.clientX)}
          onPointerUp={handleDragEnd}
          onPointerLeave={handleDragEnd}
        >
          <div className="overflow-hidden">
            <div
              className={`flex will-change-transform ${isTransitioning && !isDragging ? 'transition-transform duration-300 ease-[cubic-bezier(0.25,1,0.5,1)]' : 'transition-none'}`}
              style={{ transform: `translateX(calc(-${displayIndex * 100}% + ${dragOffset}px))` }}
              onTransitionEnd={onTransitionEnd}
            >
              {sets.map((set, setIndex) => (
                <div key={setIndex} className="min-w-full flex gap-3 px-1 py-4">
                  {set?.map((product) => (
                    <div key={product.id} className="w-[calc(50%-8px)] shrink-0">
                      <CardItem {...product} />
                    </div>
                  ))}
                  {set?.length === 1 && <div className="w-[calc(50%-8px)] shrink-0" />}
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              prevSlide();
            }}
            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 p-2.5 bg-white/95 rounded-full shadow-lg text-emerald -ml-3 border border-[#eaddcf] active:scale-90 transition-all"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              nextSlide();
            }}
            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 p-2.5 bg-white/95 rounded-full shadow-lg text-emerald -mr-3 border border-[#eaddcf] active:scale-90 transition-all"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}
