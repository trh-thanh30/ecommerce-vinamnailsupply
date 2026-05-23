import { useState, useCallback, useEffect, useRef } from 'react';

export function useImageZoom() {
  const [zoomPos, setZoomPos] = useState({ x: 0, y: 0 });
  const [isZoomed, setIsZoomed] = useState(false);
  const boundsRef = useRef<DOMRect | null>(null);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const bounds = boundsRef.current ?? e.currentTarget.getBoundingClientRect();
    const { left, top, width, height } = bounds;

    // clientX/Y là tọa độ chuột so với viewport,
    // left/top là tọa độ của container so với viewport.
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;

    // Giới hạn x, y trong khoảng 0-100 để tránh lỗi hiển thị
    const constrainedX = Math.max(0, Math.min(100, x));
    const constrainedY = Math.max(0, Math.min(100, y));

    setZoomPos({ x: constrainedX, y: constrainedY });
  }, []);

  const handleMouseEnter = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    boundsRef.current = e.currentTarget.getBoundingClientRect();
    setIsZoomed(true);
  }, []);
  const handleMouseLeave = useCallback(() => {
    boundsRef.current = null;
    setIsZoomed(false);
  }, []);

  useEffect(() => {
    if (!isZoomed) return;

    const clearBounds = () => {
      boundsRef.current = null;
    };

    window.addEventListener('resize', clearBounds);
    window.addEventListener('scroll', clearBounds, { passive: true });

    return () => {
      window.removeEventListener('resize', clearBounds);
      window.removeEventListener('scroll', clearBounds);
    };
  }, [isZoomed]);

  return {
    zoomPos,
    isZoomed,
    handleMouseMove,
    handleMouseEnter,
    handleMouseLeave,
    zoomStyles: {
      transform: isZoomed ? 'scale(2.5)' : 'scale(1)',
      transformOrigin: `${zoomPos.x}% ${zoomPos.y}%`,
    },
  };
}
