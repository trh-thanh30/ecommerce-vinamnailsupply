import { useState, useCallback } from 'react';

export function useImageZoom() {
  const [zoomPos, setZoomPos] = useState({ x: 0, y: 0 });
  const [isZoomed, setIsZoomed] = useState(false);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();

    // clientX/Y là tọa độ chuột so với viewport,
    // left/top là tọa độ của container so với viewport.
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;

    // Giới hạn x, y trong khoảng 0-100 để tránh lỗi hiển thị
    const constrainedX = Math.max(0, Math.min(100, x));
    const constrainedY = Math.max(0, Math.min(100, y));

    setZoomPos({ x: constrainedX, y: constrainedY });
  }, []);

  const handleMouseEnter = useCallback(() => setIsZoomed(true), []);
  const handleMouseLeave = useCallback(() => setIsZoomed(false), []);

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
