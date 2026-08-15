'use client';

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import FallbackImage, { getImageListSrc } from '@/app/components/ui/FallbackImage';

interface ProductLightboxProps {
  images: string[];
  initialIndex: number;
  isOpen: boolean;
  onClose: () => void;
}

export default function ProductLightbox({
  images,
  initialIndex,
  isOpen,
  onClose,
}: ProductLightboxProps) {
  const lightboxImages = useMemo(() => getImageListSrc(images), [images]);
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [startY, setStartY] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);

  // Zoom states
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [lastPinchDistance, setLastPinchDistance] = useState(0);
  const touchCount = useRef(0);

  // Reset states when opening or changing image
  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(Math.min(initialIndex, Math.max(0, lightboxImages.length - 1)));
      document.body.style.overflow = 'hidden';
      setScale(1);
      setPosition({ x: 0, y: 0 });
    } else {
      document.body.style.overflow = 'unset';
    }
  }, [isOpen, initialIndex, lightboxImages.length]);

  useEffect(() => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  }, [currentIndex]);

  const handleNext = useCallback(
    (force = false) => {
      if (currentIndex < lightboxImages.length - 1 && (force || scale <= 1.1)) {
        setCurrentIndex((prev) => prev + 1);
      }
    },
    [currentIndex, lightboxImages.length, scale],
  );

  const handlePrev = useCallback(
    (force = false) => {
      if (currentIndex > 0 && (force || scale <= 1.1)) {
        setCurrentIndex((prev) => prev - 1);
      }
    },
    [currentIndex, scale],
  );

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'ArrowRight') handleNext(true);
      if (e.key === 'ArrowLeft') handlePrev(true);
      if (e.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleNext, handlePrev, onClose]);

  const resetZoom = () => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  };

  // Drag & Pan handlers
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.isPrimary) {
      setIsDragging(true);
      setStartX(e.clientX);
      setStartY(e.clientY);
      setDragOffset(0);
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!isDragging || !e.isPrimary || touchCount.current > 1) return;

    if (scale > 1.05) {
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;

      setPosition((prev) => {
        const newX = prev.x + dx;
        const newY = prev.y + dy;

        // Tính toán biên an toàn dựa trên scale
        const maxX = (window.innerWidth * (scale - 1)) / 2;
        const maxY = (window.innerHeight * (scale - 1)) / 2;

        return {
          x: Math.max(-maxX, Math.min(maxX, newX)),
          y: Math.max(-maxY, Math.min(maxY, newY)),
        };
      });
      setStartX(e.clientX);
      setStartY(e.clientY);
    } else {
      setDragOffset(e.clientX - startX);
    }
  };

  const onPointerUp = () => {
    setIsDragging(false);
    if (scale <= 1.1) {
      const threshold = 60;
      if (dragOffset < -threshold && currentIndex < lightboxImages.length - 1) {
        handleNext();
      } else if (dragOffset > threshold && currentIndex > 0) {
        handlePrev();
      }
    }
    setDragOffset(0);
  };

  // Multi-touch Pinch logic
  const handleTouchStart = (e: React.TouchEvent) => {
    touchCount.current = e.touches.length;
    if (e.touches.length === 2 && e.touches[0] && e.touches[1]) {
      const dist = Math.hypot(
        e.touches[0].pageX - e.touches[1].pageX,
        e.touches[0].pageY - e.touches[1].pageY,
      );
      setLastPinchDistance(dist);
      setIsDragging(false); // Khóa pan khi đang pinch
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && e.touches[0] && e.touches[1]) {
      const dist = Math.hypot(
        e.touches[0].pageX - e.touches[1].pageX,
        e.touches[0].pageY - e.touches[1].pageY,
      );

      if (lastPinchDistance > 0) {
        const delta = dist / lastPinchDistance;
        setScale((prev) => {
          const newScale = Math.min(Math.max(prev * delta, 1), 8); // Tăng max scale lên 8
          return newScale;
        });
      }
      setLastPinchDistance(dist);
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    touchCount.current = e.touches.length;
    if (touchCount.current < 2) {
      setLastPinchDistance(0);
      // Khi nhả pinch, kiểm tra lại vị trí để không bị lệch biên
      setPosition((prev) => {
        const maxX = (window.innerWidth * (scale - 1)) / 2;
        const maxY = (window.innerHeight * (scale - 1)) / 2;
        return {
          x: Math.max(-maxX, Math.min(maxX, prev.x)),
          y: Math.max(-maxY, Math.min(maxY, prev.y)),
        };
      });
    }
  };

  if (!isOpen) return null;

  const content = (
    <div
      className="fixed inset-0 z-[99999] bg-black/95 backdrop-blur-sm flex flex-col select-none touch-none"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Permanent Close Button - Higher Z than everything */}
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          onClose();
        }}
        className="fixed top-6 right-6 z-[100000] p-2 bg-white hover:bg-zinc-100 rounded-full text-zinc-900 border border-zinc-200 active:scale-95 transition-all shadow-lg"
        aria-label="Close lightbox"
      >
        <X size={20} strokeWidth={3} />
      </button>

      {/* Header UI (Info only) */}
      <div
        className={`flex items-center justify-center p-6 z-10 transition-opacity duration-300 ${scale > 1.2 ? 'opacity-0' : 'opacity-100'}`}
      >
        <div className="bg-white/10 backdrop-blur-xl px-4 py-1.5 rounded-full border border-white/10 shadow-xl">
          <span className="text-white text-[10px] font-medium tracking-[0.3em] uppercase">
            {currentIndex + 1} <span className="text-white/40">/</span> {lightboxImages.length}
          </span>
        </div>
      </div>

      {/* Slider & Zoom Area */}
      <div
        className="flex-1 relative flex items-center justify-center overflow-hidden"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
      >
        {/* Navigation Hit Areas (Desktop/Tablet) */}
        {scale <= 1.05 && lightboxImages.length > 1 && (
          <>
            <div
              className="absolute left-0 top-0 bottom-0 w-1/4 z-40 cursor-pointer"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handlePrev(true);
              }}
            />
            <div
              className="absolute right-0 top-0 bottom-0 w-1/4 z-40 cursor-pointer"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleNext(true);
              }}
            />
          </>
        )}

        {/* Visible Desktop Arrows */}
        {lightboxImages.length > 1 && (
          <div
            className={`transition-opacity duration-300 hidden md:block ${scale > 1.2 ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
          >
            <button
              type="button"
              aria-label="Previous product image"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handlePrev(true);
              }}
              disabled={currentIndex === 0}
              className={`absolute left-4 md:left-8 top-1/2 -translate-y-1/2 z-50 p-3 md:p-4 bg-primary-400 hover:bg-primary-500 backdrop-blur-md rounded-full text-white border border-primary-500 active:scale-90 transition-all ${currentIndex === 0 ? 'opacity-20 cursor-not-allowed' : 'opacity-100'}`}
            >
              <ChevronLeft size={24} strokeWidth={2.5} className="md:w-8 md:h-8" />
            </button>
            <button
              type="button"
              aria-label="Next product image"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleNext(true);
              }}
              disabled={currentIndex === lightboxImages.length - 1}
              className={`absolute right-4 md:right-8 top-1/2 -translate-y-1/2 z-50 p-3 md:p-4 bg-primary-400 hover:bg-primary-500 backdrop-blur-md rounded-full text-white border border-primary-500 active:scale-90 transition-all ${currentIndex === lightboxImages.length - 1 ? 'opacity-20 cursor-not-allowed' : 'opacity-100'}`}
            >
              <ChevronRight size={24} strokeWidth={2.5} className="md:w-8 md:h-8" />
            </button>
          </div>
        )}
        <div
          className={cn(
            'flex h-full w-full items-center',
            !isDragging && 'transition-transform duration-500 ease-[0.23,1,0.32,1]',
          )}
          style={{
            transform: `translateX(calc(-${currentIndex * 100}% + ${dragOffset}px))`,
          }}
        >
          {lightboxImages.map((img, idx) => (
            <div
              key={idx}
              className="min-w-full h-full relative flex items-center justify-center overflow-hidden"
            >
              <div
                className="relative w-full h-full flex items-center justify-center"
                onClick={() => {
                  if (scale > 1.05) resetZoom();
                }}
              >
                <FallbackImage
                  src={img}
                  alt=""
                  width={1200}
                  height={1200}
                  className="max-w-full max-h-full object-contain pointer-events-none will-change-transform"
                  style={
                    idx === currentIndex
                      ? {
                          transform: `translate3d(${position.x}px, ${position.y}px, 0) scale(${scale})`,
                        }
                      : {}
                  }
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Thumbnails */}
      <div
        className={`p-6 flex justify-center gap-3 overflow-x-auto scrollbar-hide transition-all duration-500 ${scale > 1.2 ? 'opacity-0 translate-y-20' : 'opacity-100 translate-y-0'}`}
      >
        {lightboxImages.map((img, idx) => (
          <button
            type="button"
            key={idx}
            onClick={(e) => {
              e.preventDefault();
              if (scale <= 1.05) {
                setCurrentIndex(idx);
              }
            }}
            className={`w-12 h-12 rounded-xl border-2 overflow-hidden shrink-0 transition-all ${currentIndex === idx ? 'border-primary-400 scale-110 shadow-lg shadow-primary-400/20' : 'border-white/10 opacity-40'}`}
          >
            <FallbackImage
              src={img}
              alt=""
              width={64}
              height={64}
              className="w-full h-full object-cover"
            />
          </button>
        ))}
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(content, document.body);
  }

  return null;
}
