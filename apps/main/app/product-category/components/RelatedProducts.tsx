'use client';

import { useState, useMemo, useCallback } from 'react';
import { RELATED_PRODUCTS } from '../schema/product';
import AddToBasketButton from '../../components/products/AddToBasketButton';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface ProductData {
  id: string;
  name: string;
  price: number;
  img: string;
}

function CardItem({ id, name, price, img }: ProductData) {
  return (
    <div className="group bg-white border border-gray-100 rounded-xl overflow-hidden hover:shadow-lg transition-all duration-300 flex grow flex-col h-full relative">
      <Link
        href={`/product/${id}`}
        className="relative block overflow-hidden aspect-square bg-zinc-50"
      >
        <Image
          src={img}
          alt={name}
          width={300}
          height={360}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
      </Link>
      <div className="p-2 md:p-3 flex flex-col grow text-center">
        <span className="text-[8px] md:text-[9px] font-bold text-pink-500/70 group-hover:text-pink-500 mb-1 uppercase tracking-widest transition-colors duration-300">
          Gel Polish
        </span>
        <Link href={`/product/${id}`} className="block">
          <h3 className="text-[10px] md:text-[11px] font-bold text-zinc-800 group-hover:text-pink-500 line-clamp-2 min-h-[24px] md:min-h-[30px] mb-2 uppercase tracking-tight leading-tight transition-colors duration-300">
            {name}
          </h3>
        </Link>
        <div className="mt-auto">
          <div className="flex items-baseline justify-center gap-x-1 mb-1">
            <span className="text-[18px] md:text-[22px] font-black text-zinc-900 whitespace-nowrap tracking-tighter leading-none">
              £{price.toFixed(2)}
            </span>
            <span className="text-[8px] md:text-[9px] font-bold text-zinc-400 uppercase tracking-tighter whitespace-nowrap">
              inc. VAT
            </span>
          </div>
          <AddToBasketButton
            product={{
              id,
              name,
              price,
              image: img,
            }}
            variant="outline"
            className="mt-2 md:mt-3 w-full py-1.5 md:py-2 text-[11px]"
          />
        </div>
      </div>
    </div>
  );
}

export default function RelatedProducts() {
  const [displayIndex, setDisplayIndex] = useState(1);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);

  // Lấy dữ liệu mẫu và đảm bảo kiểu dữ liệu
  const products: ProductData[] = useMemo(() => RELATED_PRODUCTS.slice(0, 5), []);

  // Chia nhóm 2 sản phẩm mỗi trang cho mobile
  const originalSets = useMemo(() => {
    const result: ProductData[][] = [];
    if (products.length === 0) return result;

    for (let i = 0; i < products.length; i += 2) {
      const set = products.slice(i, i + 2);
      if (set.length === 1 && products.length > 1 && products[0]) {
        set.push(products[0]);
      }
      result.push(set);
    }
    return result;
  }, [products]);

  // Clone bộ đầu và cuối để làm vòng lặp vô tận
  const sets = useMemo(() => {
    if (originalSets.length <= 1) return originalSets;
    const lastSet = originalSets[originalSets.length - 1];
    const firstSet = originalSets[0];
    if (!lastSet || !firstSet) return originalSets;

    return [lastSet, ...originalSets, firstSet];
  }, [originalSets]);

  const totalSets = originalSets.length;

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
    if (displayIndex === 0) {
      setDisplayIndex(totalSets);
    } else if (displayIndex === totalSets + 1) {
      setDisplayIndex(1);
    }
  };

  const handleDragStart = (e: React.PointerEvent, clientX: number) => {
    if ((e.target as HTMLElement).closest('button')) return;

    setIsTransitioning(false);
    setIsDragging(true);
    setStartX(clientX);
    setDragOffset(0);

    // Sync lại vị trí nếu đang ở bộ clone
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
    <div className="mt-20 py-12 border-t border-zinc-100">
      <h2 className="text-[16px] md:text-[20px] font-black uppercase tracking-[0.2em] text-zinc-900 mb-8">
        Related Products
      </h2>

      {/* Desktop View */}
      <div className="hidden md:grid md:grid-cols-5 gap-4 lg:gap-6">
        {products.map((product) => (
          <CardItem key={product.id} {...product} />
        ))}
      </div>

      {/* Mobile Slider View */}
      <div className="md:hidden relative px-2">
        <div
          className="relative overflow-visible select-none touch-pan-y"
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
              {sets.map((set, sIdx) => (
                <div key={`set-${sIdx}`} className="min-w-full grid grid-cols-2 gap-3 px-1 py-4">
                  {set.map((product, pIdx) => (
                    <CardItem key={`set-${sIdx}-${product.id}-${pIdx}`} {...product} />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Navigation Buttons */}
        {totalSets > 1 && (
          <>
            <button
              onClick={(e) => {
                e.stopPropagation();
                prevSlide();
              }}
              className="absolute left-[-10px] top-[40%] -translate-y-1/2 z-10 p-2 bg-white rounded-full shadow-xl text-pink-500 border border-zinc-100 active:scale-90 transition-all"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                nextSlide();
              }}
              className="absolute right-[-10px] top-[40%] -translate-y-1/2 z-10 p-2 bg-white rounded-full shadow-xl text-pink-500 border border-zinc-100 active:scale-90 transition-all"
            >
              <ChevronRight size={18} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
