'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Image from 'next/image';
import { X } from 'lucide-react';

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
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [startY, setStartY] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);

  // Zoom states
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [lastPinchDistance, setLastPinchDistance] = useState(0);
  const touchCount = useRef(0);

  // Reset states when opening or changing image
  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(initialIndex);
      document.body.style.overflow = 'hidden';
      setScale(1);
      setPosition({ x: 0, y: 0 });
    } else {
      document.body.style.overflow = 'unset';
    }
  }, [isOpen, initialIndex]);

  useEffect(() => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  }, [currentIndex]);

  const handleNext = useCallback(() => {
    if (currentIndex < images.length - 1 && scale <= 1.05) {
      setIsTransitioning(true);
      setCurrentIndex((prev) => prev + 1);
      setTimeout(() => setIsTransitioning(false), 300);
    }
  }, [currentIndex, images.length, scale]);

  const handlePrev = useCallback(() => {
    if (currentIndex > 0 && scale <= 1.05) {
      setIsTransitioning(true);
      setCurrentIndex((prev) => prev - 1);
      setTimeout(() => setIsTransitioning(false), 300);
    }
  }, [currentIndex, scale]);

  const resetZoom = () => {
    setIsTransitioning(true);
    setScale(1);
    setPosition({ x: 0, y: 0 });
    setTimeout(() => setIsTransitioning(false), 300);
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
    if (scale <= 1.05) {
      const threshold = 60;
      if (dragOffset < -threshold && currentIndex < images.length - 1) {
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

  return (
    <div
      className="fixed inset-0 z-10001 bg-black flex flex-col select-none touch-none"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Header UI */}
      <div
        className={`flex items-center justify-between p-4 z-10 transition-opacity duration-300 ${scale > 1.2 ? 'opacity-0' : 'opacity-100'}`}
      >
        <div className="bg-white/10 backdrop-blur-md px-3 py-1 rounded-full border border-white/20">
          <span className="text-white text-xs font-bold tracking-widest">
            {currentIndex + 1} / {images.length}
          </span>
        </div>
        <button
          onClick={onClose}
          className="p-2 bg-white/10 backdrop-blur-md rounded-full text-white border border-white/20 active:scale-90 transition-all"
        >
          <X size={20} />
        </button>
      </div>

      {/* Slider & Zoom Area */}
      <div
        className="flex-1 relative flex items-center justify-center overflow-hidden"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
      >
        <div
          className={`flex h-full w-full items-center ${isTransitioning ? 'transition-transform duration-300 ease-out' : ''}`}
          style={{
            transform: `translateX(calc(-${currentIndex * 100}% + ${dragOffset}px))`,
          }}
        >
          {images.map((img, idx) => (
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
                <Image
                  src={img}
                  alt=""
                  width={1200}
                  height={1200}
                  className="max-w-full max-h-full object-contain pointer-events-none will-change-transform"
                  style={
                    idx === currentIndex
                      ? {
                          transform: `translate3d(${position.x}px, ${position.y}px, 0) scale(${scale})`,
                          transition:
                            isTransitioning || (!isDragging && touchCount.current === 0)
                              ? 'transform 300ms ease-out'
                              : 'none',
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
        {images.map((img, idx) => (
          <button
            key={idx}
            onClick={() => {
              if (scale <= 1.05) {
                setIsTransitioning(true);
                setCurrentIndex(idx);
                setTimeout(() => setIsTransitioning(false), 300);
              }
            }}
            className={`w-12 h-12 rounded-xl border-2 overflow-hidden shrink-0 transition-all ${currentIndex === idx ? 'border-pink-500 scale-110 shadow-lg shadow-pink-500/20' : 'border-white/10 opacity-40'}`}
          >
            <Image src={img} alt="" width={64} height={64} className="w-full h-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}
