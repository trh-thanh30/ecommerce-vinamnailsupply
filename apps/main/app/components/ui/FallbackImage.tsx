'use client';

import Image, { type ImageProps } from 'next/image';
import { useEffect, useRef, useState } from 'react';

export const DEFAULT_IMAGE_FALLBACK = '/images/vinam-no-image-card.svg';
export const THUMBNAIL_IMAGE_FALLBACK = '/images/vinam-no-image-thumb.svg';
const DEFAULT_BLUR_DATA_URL =
  'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMiIgaGVpZ2h0PSIxMiI+PHJlY3Qgd2lkdGg9IjEyIiBoZWlnaHQ9IjEyIiBmaWxsPSIjZjRmNGY1Ii8+PC9zdmc+';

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
  blurDataURL?: string;
};

export default function FallbackImage({
  src,
  fallbackVariant = 'card',
  fallbackSrc,
  fallbackClassName = 'object-cover p-0',
  onError,
  onLoad,
  className,
  blurDataURL,
  ...props
}: FallbackImageProps) {
  const resolvedFallbackSrc = fallbackSrc ?? getFallbackSrc(fallbackVariant);
  const resolvedSrc = getImageSrc(src, resolvedFallbackSrc);
  const [imageSrc, setImageSrc] = useState(resolvedSrc);
  const [isLoaded, setIsLoaded] = useState(false);
  const previousResolvedSrc = useRef(resolvedSrc);
  const isFallback = imageSrc === resolvedFallbackSrc;

  useEffect(() => {
    if (previousResolvedSrc.current === resolvedSrc) {
      return;
    }

    previousResolvedSrc.current = resolvedSrc;
    setImageSrc(resolvedSrc);
    setIsLoaded(false);
  }, [resolvedSrc]);

  return (
    <Image
      {...props}
      src={imageSrc}
      placeholder={isFallback ? 'empty' : 'blur'}
      blurDataURL={isFallback ? undefined : (blurDataURL ?? DEFAULT_BLUR_DATA_URL)}
      className={[
        className,
        isFallback ? fallbackClassName : null,
        !isFallback && !isLoaded ? 'scale-[1.02] blur-md' : 'scale-100 blur-0',
        'transition-[filter,transform] duration-500 ease-out',
      ]
        .filter(Boolean)
        .join(' ')}
      onLoad={(event) => {
        setIsLoaded(true);
        onLoad?.(event);
      }}
      onError={(event) => {
        if (imageSrc !== resolvedFallbackSrc) {
          setImageSrc(resolvedFallbackSrc);
          setIsLoaded(false);
        }

        onError?.(event);
      }}
    />
  );
}
