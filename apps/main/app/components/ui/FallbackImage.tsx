'use client';

import Image, { type ImageProps } from 'next/image';
import { useEffect, useState } from 'react';

export const DEFAULT_IMAGE_FALLBACK = '/images/vinam-no-image-card.svg';
export const THUMBNAIL_IMAGE_FALLBACK = '/images/vinam-no-image-thumb.svg';

type FallbackImageVariant = 'card' | 'thumbnail';

function getFallbackSrc(variant: FallbackImageVariant) {
  return variant === 'thumbnail' ? THUMBNAIL_IMAGE_FALLBACK : DEFAULT_IMAGE_FALLBACK;
}

export function getImageSrc(src?: string | null, fallbackSrc = DEFAULT_IMAGE_FALLBACK) {
  return src?.trim() ? src : fallbackSrc;
}

export function getImageListSrc(
  sources?: Array<string | null | undefined> | null,
  fallbackSrc = DEFAULT_IMAGE_FALLBACK,
) {
  const validSources = sources?.filter((source): source is string => Boolean(source?.trim())) ?? [];
  return validSources.length > 0 ? validSources : [fallbackSrc];
}

type FallbackImageProps = Omit<ImageProps, 'src'> & {
  src?: string | null;
  fallbackSrc?: string;
  fallbackVariant?: FallbackImageVariant;
  fallbackClassName?: string;
};

export default function FallbackImage({
  src,
  fallbackVariant = 'card',
  fallbackSrc,
  fallbackClassName = 'object-cover p-0',
  onError,
  className,
  ...props
}: FallbackImageProps) {
  const resolvedFallbackSrc = fallbackSrc ?? getFallbackSrc(fallbackVariant);
  const resolvedSrc = getImageSrc(src, resolvedFallbackSrc);
  const [imageSrc, setImageSrc] = useState(resolvedSrc);
  const isFallback = imageSrc === resolvedFallbackSrc;

  useEffect(() => {
    setImageSrc(resolvedSrc);
  }, [resolvedSrc]);

  return (
    <Image
      {...props}
      src={imageSrc}
      className={[className, isFallback ? fallbackClassName : null].filter(Boolean).join(' ')}
      onError={(event) => {
        if (imageSrc !== resolvedFallbackSrc) {
          setImageSrc(resolvedFallbackSrc);
        }

        onError?.(event);
      }}
    />
  );
}
