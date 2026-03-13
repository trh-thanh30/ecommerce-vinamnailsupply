import { useState, useCallback } from 'react';
import Image from 'next/image';
import SaleBadge from './SaleBadge';
import { useImageZoom } from '../hooks/useImageZoom';
import ProductLightbox from './ProductLightbox';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function ProductGallery({
  images,
  discount,
}: {
  images: string[];
  discount?: number;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const { handleMouseMove, handleMouseEnter, handleMouseLeave, zoomStyles } = useImageZoom();

  const handleNext = useCallback(() => {
    if (activeIndex < images.length - 1) {
      setIsTransitioning(true);
      setActiveIndex((prev) => prev + 1);
    }
  }, [activeIndex, images.length]);

  const handlePrev = useCallback(() => {
    if (activeIndex > 0) {
      setIsTransitioning(true);
      setActiveIndex((prev) => prev - 1);
    }
  }, [activeIndex]);

  const onPointerDown = (e: React.PointerEvent) => {
    // Chỉ kích hoạt drag trên mobile hoặc khi không đang zoom (desktop)
    if (window.innerWidth < 768) {
      setIsDragging(true);
      setStartX(e.clientX);
      setDragOffset(0);
      setIsTransitioning(false);
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    setDragOffset(e.clientX - startX);
  };

  const onPointerUp = () => {
    if (!isDragging) return;

    setIsDragging(false);
    const threshold = 60;

    if (dragOffset < -threshold && activeIndex < images.length - 1) {
      handleNext();
    } else if (dragOffset > threshold && activeIndex > 0) {
      handlePrev();
    } else {
      setIsTransitioning(true);
    }
    setDragOffset(0);
  };

  const handleMainImageClick = () => {
    // Chỉ mở lightbox nếu không phải đang kết thúc một cú kéo
    if (Math.abs(dragOffset) < 10) {
      setIsLightboxOpen(true);
    }
  };

  const onTransitionEnd = () => {
    setIsTransitioning(false);
  };

  return (
    <div className="flex flex-col gap-3 relative grow">
      <div
        className="w-full aspect-square bg-white border border-zinc-100 relative group overflow-hidden rounded-xl shrink-0 cursor-zoom-in touch-pan-y"
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onClick={handleMainImageClick}
      >
        <SaleBadge discount={discount} />

        {/* Main Images Slider */}
        <div
          className={`flex h-full w-full will-change-transform ${isTransitioning ? 'transition-transform duration-300 ease-out' : 'transition-none'}`}
          style={{
            transform: `translateX(calc(-${activeIndex * 100}% + ${dragOffset}px))`,
          }}
          onTransitionEnd={onTransitionEnd}
        >
          {images.map((img, idx) => (
            <div key={idx} className="min-w-full h-full relative">
              <div
                className="w-full h-full transition-transform duration-200 ease-out"
                style={idx === activeIndex ? {
                  // Chỉ áp dụng zoom nội tại trên Desktop (md: 768px trở lên)
                  ...(typeof window !== 'undefined' && window.innerWidth >= 768 ? zoomStyles : {})
                } : {}}
              >
                <Image
                  src={img}
                  alt={`Product detail ${idx}`}
                  width={800}
                  height={800}
                  className="w-full h-full object-contain p-2 pointer-events-none"
                />
              </div>
            </div>
          ))}
        </div>

        {/* Navigation Arrows (Desktop Only) */}
        {images.length > 1 && (
          <div className="hidden md:block">
            <button
              onClick={(e) => { e.stopPropagation(); handlePrev(); }}
              className={`absolute left-2 top-1/2 -translate-y-1/2 z-10 p-2 bg-white/80 rounded-full shadow-sm text-zinc-600 hover:text-pink-500 transition-all ${activeIndex === 0 ? 'opacity-0 pointer-events-none' : 'opacity-0 group-hover:opacity-100'}`}
            >
              <ChevronLeft size={20} />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); handleNext(); }}
              className={`absolute right-2 top-1/2 -translate-y-1/2 z-10 p-2 bg-white/80 rounded-full shadow-sm text-zinc-600 hover:text-pink-500 transition-all ${activeIndex === images.length - 1 ? 'opacity-0 pointer-events-none' : 'opacity-0 group-hover:opacity-100'}`}
            >
              <ChevronRight size={20} />
            </button>
          </div>
        )}

        {/* Indicator (Mobile Only) */}
        {images.length > 1 && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5 md:hidden">
            {images.map((_, i) => (
              <div
                key={i}
                className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${i === activeIndex ? 'bg-pink-500 w-4' : 'bg-zinc-300'}`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Thumbnails */}
      <div className={`flex flex-wrap gap-2 ${images.length > 4 ? 'justify-start' : 'justify-center'}`}>
        {images.map((img, idx) => (
          <button
            key={idx}
            onClick={() => {
              setIsTransitioning(true);
              setActiveIndex(idx);
            }}
            className={`w-16 h-16 border rounded-md overflow-hidden transition-all bg-white p-1 ${activeIndex === idx ? 'border-pink-500 ring-1 ring-pink-500' : 'border-zinc-200 opacity-70 hover:opacity-100 hover:border-zinc-300'}`}
          >
            <Image
              src={img}
              alt={`Thumbnail ${idx}`}
              width={64}
              height={64}
              className="w-full h-full object-contain"
            />
          </button>
        ))}
      </div>

      <ProductLightbox
        images={images}
        initialIndex={activeIndex}
        isOpen={isLightboxOpen}
        onClose={() => setIsLightboxOpen(false)}
      />
    </div>
  );
}
