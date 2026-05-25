'use client';

import { useState } from 'react';
import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StarRatingProps {
  rating: number;
  max?: number;
  size?: number;
  className?: string;
  showText?: boolean;
  count?: number;
  interactive?: boolean;
  onChange?: (rating: number) => void;
}

export default function StarRating({
  rating,
  max = 5,
  size = 16,
  className,
  showText = false,
  count,
  interactive = false,
  onChange,
}: StarRatingProps) {
  const [hoverRating, setHoverRating] = useState<number | null>(null);

  const displayRating = hoverRating !== null ? hoverRating : rating;

  const stars = Array.from({ length: max }, (_, i) => {
    const starValue = i + 1;
    const isFull = displayRating >= starValue;
    const isHalf = !isFull && displayRating >= starValue - 0.5;

    return (
      <button
        key={i}
        type="button"
        disabled={!interactive}
        aria-label={
          interactive ? `Rate ${starValue} out of ${max}` : `${starValue} out of ${max} stars`
        }
        className={cn(
          'p-0.5 transition-all duration-200',
          interactive && 'hover:scale-150 hover:brightness-110 cursor-pointer',
          !interactive && 'cursor-default',
        )}
        onMouseEnter={() => interactive && setHoverRating(starValue)}
        onMouseLeave={() => interactive && setHoverRating(null)}
        onClick={() => interactive && onChange?.(starValue)}
      >
        {isFull ? (
          <Star size={size} className="fill-primary-500 text-primary-500" />
        ) : isHalf ? (
          <div className="relative">
            <Star size={size} className="text-zinc-300" />
            <div className="absolute inset-0 overflow-hidden w-[50%]">
              <Star size={size} className="fill-primary-500 text-primary-500" />
            </div>
          </div>
        ) : (
          <Star size={size} className="text-zinc-300" />
        )}
      </button>
    );
  });

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div className="flex items-center">{stars}</div>
      {showText && (
        <span className="text-xs font-semibold text-zinc-600">
          {rating.toFixed(1)}
          {count !== undefined && (
            <span className="text-zinc-400 ml-1 font-medium">({count} reviews)</span>
          )}
        </span>
      )}
    </div>
  );
}
