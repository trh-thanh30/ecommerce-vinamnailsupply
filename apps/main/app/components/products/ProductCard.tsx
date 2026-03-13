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
}

const generateLink = (id: string, name: string) => {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  return `/product/${slug}`;
};

const DUMMY_PRODUCTS: ProductData[] = [
  {
    id: '1',
    productName: 'CND Shellac – Base Coat 12.5ml & Top Coat 15ml COMBO',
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
  // {
  //   id: '6',
  //   productName: 'CND Led Lamp',
  //   category: 'UV & LED Lamps',
  //   img: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2020/03/CND-Led-Lamp-300x360.jpg',
  //   originPrice: 45.0,
  //   priceNow: 39.0,
  //   link: generateLink('6', 'CND Led Lamp'),
  // },
];

function CardItem(product: ProductData) {
  const { id, img, link, productName, category, originPrice, priceNow } = product;
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  return (
    <>
      <div className="group bg-white border border-gray-100 rounded-xl overflow-hidden hover:shadow-lg transition-all duration-300 flex flex-col h-full relative">
        {originPrice > priceNow && <SaleBtn />}
        
        {/* Quick View Button - Desktop Only */}
        <button 
          onClick={() => setIsPreviewOpen(true)}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 bg-white/95 text-zinc-800 p-3 rounded-full shadow-xl opacity-0 scale-90 group-hover:opacity-100 group-hover:scale-100 transition-all duration-300 hover:bg-primary-pink hover:text-white hidden md:flex items-center gap-2 font-bold text-[10px] uppercase tracking-tighter"
        >
          <Eye size={16} />
          Quick View
        </button>

        <Link href={link} className="relative block overflow-hidden aspect-square bg-zinc-50">
          <Image
            src={img}
            alt={productName}
            width={300}
            height={360}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />

          {/* Floating Wishlist Button */}
          <div className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <AddToWishlistButton 
              product={{
                id,
                name: productName,
                price: priceNow,
                image: img
              }}
              variant="minimal"
              className="bg-white/80 backdrop-blur-sm rounded-full shadow-sm"
            />
          </div>
        </Link>
        <div className="p-2 md:p-3 flex flex-col flex-grow text-center">
          {/* Product Card Category */}
          <span className="text-[8px] md:text-[9px] font-bold text-primary-pink/70 group-hover:text-primary-pink mb-1 uppercase tracking-widest transition-colors duration-300">
            {category}
          </span>
          <Link href={link} className="block">
            <h3 className="text-[10px] md:text-[11px] font-bold text-zinc-800 group-hover:text-primary-pink line-clamp-2 min-h-[24px] md:min-h-[30px] mb-2 uppercase tracking-tight leading-tight transition-colors duration-300">
              {productName}
            </h3>
          </Link>
          {/* Product Card Price */}
          <div className="mt-auto">
            <div className="flex items-baseline justify-center gap-x-2 md:gap-x-3 mb-1">
              {originPrice > priceNow && (
                <span className="text-[9px] md:text-[11px] text-zinc-400 line-through font-medium">
                  £{originPrice.toFixed(2)}
                </span>
              )}
              <span className="text-[18px] md:text-[22px] font-black text-zinc-900 whitespace-nowrap tracking-tighter leading-none">
                £{priceNow.toFixed(2)}
              </span>
              <span className="text-[8px] md:text-[9px] font-bold text-zinc-400 uppercase tracking-tighter whitespace-nowrap">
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
              variant="outline"
              className="mt-2 md:mt-3 w-full py-1.5 md:py-2 text-[11px]"
            />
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

export default function ProductCard() {
  const totalSets = Math.ceil(DUMMY_PRODUCTS.length / 2);
  const [displayIndex, setDisplayIndex] = useState(1);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);

  const sets = useMemo(() => {
    const originalSets = [];
    for (let i = 0; i < DUMMY_PRODUCTS.length; i += 2) {
      originalSets.push(DUMMY_PRODUCTS.slice(i, i + 2));
    }
    return [originalSets[originalSets.length - 1], ...originalSets, originalSets[0]];
  }, []);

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

  // Drag Handlers
  const handleDragStart = (e: React.PointerEvent, clientX: number) => {
    if ((e.target as HTMLElement).closest('button')) return;

    setIsTransitioning(false);
    setIsDragging(true);
    setStartX(clientX);
    setDragOffset(0);

    // Sync position if at clones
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
    <div className="w-full mb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Desktop Grid */}
        <div className="hidden md:grid md:grid-cols-4 lg:grid-cols-5  gap-4">
          {DUMMY_PRODUCTS.map((product) => (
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
                    <div key={product.id} className="w-[calc(50%-6px)] flex-shrink-0">
                      <CardItem {...product} />
                    </div>
                  ))}
                  {set?.length === 1 && <div className="w-[calc(50%-6px)] flex-shrink-0" />}
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={(e) => { e.stopPropagation(); prevSlide(); }}
            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 p-2 bg-white/90 rounded-full shadow-lg text-pink-500 -ml-2 border border-pink-100 active:scale-95 transition-transform"
          >
            <ChevronLeft size={24} />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); nextSlide(); }}
            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 p-2 bg-white/90 rounded-full shadow-lg text-pink-500 -mr-2 border border-pink-100 active:scale-95 transition-transform"
          >
            <ChevronRight size={24} />
          </button>
        </div>
      </div>
    </div>
  );
}
