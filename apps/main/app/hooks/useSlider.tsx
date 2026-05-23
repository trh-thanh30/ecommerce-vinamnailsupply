import React, { useState, useCallback, useEffect, useMemo } from 'react';

interface UseSliderProps {
  totalSlides: number;
  autoplayInterval?: number;
  enabled?: boolean;
}

export default function useSlider({
  totalSlides,
  autoplayInterval = 5000,
  enabled = true,
}: UseSliderProps) {
  // activeIndex: Slide thật (0 đến N-1) - Dùng cho dots/indicators
  const [activeIndex, setActiveIndex] = useState(0);
  // displayIndex: Slide hiển thị trong mảng đã clone (0 = clone của cuối, 1..N = thật, N+1 = clone của đầu)
  const [displayIndex, setDisplayIndex] = useState(1);

  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [startX, setStartX] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Hàm cập nhật cả 2 index đồng bộ
  const updateIndexes = useCallback(
    (newDisplayIdx: number) => {
      setDisplayIndex(newDisplayIdx);

      // Tính toán activeIndex thật để cập nhật dots ngay lập tức
      if (newDisplayIdx === 0) {
        setActiveIndex(totalSlides - 1);
      } else if (newDisplayIdx === totalSlides + 1) {
        setActiveIndex(0);
      } else {
        setActiveIndex(newDisplayIdx - 1);
      }
    },
    [totalSlides],
  );

  const nextSlide = useCallback(() => {
    if (!enabled || isTransitioning) return;
    setIsTransitioning(true);
    updateIndexes(displayIndex + 1);
  }, [displayIndex, enabled, isTransitioning, updateIndexes]);

  const prevSlide = useCallback(() => {
    if (!enabled || isTransitioning) return;
    setIsTransitioning(true);
    updateIndexes(displayIndex - 1);
  }, [displayIndex, enabled, isTransitioning, updateIndexes]);

  const goToSlide = useCallback(
    (index: number) => {
      if (!enabled || isTransitioning || index === activeIndex) return;
      setIsTransitioning(true);
      updateIndexes(index + 1);
    },
    [enabled, isTransitioning, activeIndex, updateIndexes],
  );

  // Logic Autoplay
  useEffect(() => {
    if (!enabled || totalSlides <= 1 || isPaused || isDragging || isTransitioning) return;

    const timer = setInterval(nextSlide, autoplayInterval);
    return () => clearInterval(timer);
  }, [enabled, totalSlides, isPaused, isDragging, isTransitioning, nextSlide, autoplayInterval]);

  const handleDragStart = useCallback(
    (clientX: number) => {
      if (!enabled) return;

      // Nếu đang ở slide clone, nhảy về slide thật tương ứng trước khi bắt đầu drag mới
      if (displayIndex === 0) {
        setDisplayIndex(totalSlides);
      } else if (displayIndex === totalSlides + 1) {
        setDisplayIndex(1);
      }

      setIsDragging(true);
      setIsPaused(true);
      setIsTransitioning(false);
      setStartX(clientX);
    },
    [displayIndex, enabled, totalSlides],
  );

  const handleDragMove = useCallback(
    (clientX: number) => {
      if (!enabled || !isDragging) return;
      // Thêm một chút resistance (độ kháng) nếu muốn, nhưng ở đây ta để 1:1 cho mượt
      setDragOffset(clientX - startX);
    },
    [enabled, isDragging, startX],
  );

  const handleDragEnd = useCallback(() => {
    if (!enabled || !isDragging) return;

    const threshold = 50; // Giảm từ 100 xuống 50 để nhạy hơn
    const magnitude = Math.abs(dragOffset);

    setIsDragging(false);
    setIsPaused(false);

    if (magnitude > threshold) {
      setIsTransitioning(true);
      if (dragOffset < 0) {
        updateIndexes(displayIndex + 1);
      } else {
        updateIndexes(displayIndex - 1);
      }
    } else {
      // Trượt về vị trí cũ nếu kéo chưa đủ lực
      setIsTransitioning(true);
    }
    setDragOffset(0);
  }, [enabled, isDragging, dragOffset, displayIndex, updateIndexes]);

  const onTransitionEnd = useCallback(() => {
    if (!enabled) return;

    setIsTransitioning(false);

    // Silent jump khi chạm tới các slide clone
    if (displayIndex === 0) {
      setDisplayIndex(totalSlides);
    } else if (displayIndex === totalSlides + 1) {
      setDisplayIndex(1);
    }
  }, [displayIndex, enabled, totalSlides]);

  const dragHandlers = useMemo(
    () => ({
      onMouseEnter: () => {
        if (enabled) setIsPaused(true);
      },
      onMouseLeave: () => {
        if (!enabled) return;
        setIsPaused(false);
        if (isDragging) handleDragEnd();
      },
      onMouseDown: (e: React.MouseEvent) => handleDragStart(e.clientX),
      onMouseMove: (e: React.MouseEvent) => handleDragMove(e.clientX),
      onMouseUp: handleDragEnd,
      onTouchStart: (e: React.TouchEvent) => {
        const touch = e.touches[0];
        if (touch) handleDragStart(touch.clientX);
      },
      onTouchMove: (e: React.TouchEvent) => {
        const touch = e.touches[0];
        if (touch) handleDragMove(touch.clientX);
      },
      onTouchEnd: handleDragEnd,
    }),
    [enabled, handleDragStart, handleDragMove, handleDragEnd, isDragging],
  );

  return {
    activeIndex,
    displayIndex,
    isDragging,
    dragOffset,
    isTransitioning,
    dragHandlers,
    onTransitionEnd,
    nextSlide,
    prevSlide,
    goToSlide,
  };
}
