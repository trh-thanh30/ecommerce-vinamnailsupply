'use client';

import { User } from 'lucide-react';
import Image from 'next/image';
import StarRating from '../ui/StarRating';

export interface ReviewItemProps {
  id: string;
  author: string;
  rating: number;
  date: string;
  comment: string;
  title?: string;
  images?: string[];
  isVerified?: boolean;
}

export default function ReviewItem({
  author,
  rating,
  date,
  comment,
  title,
  images = [],
  isVerified = false,
}: ReviewItemProps) {
  return (
    <div className="border border-zinc-200 p-6 mb-6 bg-white flex flex-col gap-4 group hover:border-primary-200 transition-colors">
      {/* 1. Header: User Info (Left) & Rating (Right) */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-zinc-50 border border-zinc-100 flex items-center justify-center text-primary-400 shrink-0">
            <User size={16} />
          </div>
          <div className="flex flex-col">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-widest text-zinc-900">
                {author}
              </span>
              {isVerified && (
                <span className="px-2 py-0.5 bg-primary-400 text-[10px] font-semibold text-white uppercase tracking-widest rounded-sm">
                  Verified
                </span>
              )}
            </div>
            <span className="text-[10px] font-semibold text-zinc-400 tracking-widest">
              {new Date(date).toLocaleDateString('en-US', {
                month: '2-digit',
                day: '2-digit',
                year: 'numeric',
              })}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:self-start">
          <span className="text-xs font-bold text-zinc-900 tabular-nums">{rating.toFixed(1)}</span>
          <StarRating rating={rating} size={16} className="text-primary-500" />
        </div>
      </div>

      {/* 2. Comment Content */}
      <div className="mt-1 sm:pl-11 flex flex-col gap-4">
        {title && (
          <h4 className="text-sm font-semibold text-zinc-900 uppercase tracking-tight">{title}</h4>
        )}
        <p className="text-sm text-zinc-900 leading-relaxed font-base">{comment}</p>

        {images.length > 0 && (
          <div className="flex flex-wrap gap-3 mt-2">
            {images.map((img, index) => (
              <div
                key={index}
                className="relative w-20 h-20 md:w-24 md:h-24 bg-zinc-50 border border-zinc-200 overflow-hidden cursor-zoom-in hover:border-primary-400 transition-all"
              >
                <Image
                  src={img}
                  alt={`Review attachment ${index + 1}`}
                  fill
                  className="object-cover"
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
