import { useCallback, useEffect, useMemo, useState } from 'react';

export default function useLoadedImages(imageUrls: string[]) {
  const [loadedImages, setLoadedImages] = useState<Set<string>>(() => new Set());
  const uniqueImageCount = useMemo(() => new Set(imageUrls).size, [imageUrls]);
  const isLoaded = uniqueImageCount === 0 || loadedImages.size >= uniqueImageCount;

  const handleImageLoad = useCallback((imageUrl?: string) => {
    if (!imageUrl) return;

    setLoadedImages((currentImages) => {
      if (currentImages.has(imageUrl)) return currentImages;

      const nextImages = new Set(currentImages);
      nextImages.add(imageUrl);
      return nextImages;
    });
  }, []);

  useEffect(() => {
    setLoadedImages(new Set());
  }, [imageUrls]);

  return {
    isLoaded,
    handleImageLoad,
  };
}
