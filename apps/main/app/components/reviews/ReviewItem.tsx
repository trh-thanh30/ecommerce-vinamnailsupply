'use client';

import { User } from 'lucide-react';
import Image from 'next/image';
import StarRating from '../ui/StarRating';

export interface ReviewItemProps {
  id: string;
  author: string;
  avatar?: string;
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
    <div className="py-8 border-b border-zinc-100 last:border-0 flex flex-col gap-4">
      {/* 1. User Profile & Verified Badge (MOVED TO TOP) */}
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-full bg-zinc-50 border border-zinc-100 flex items-center justify-center text-primary-400">
          <User size={16} />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-widest text-zinc-900">
            {author}
          </span>
          {isVerified && (
            <span className="px-2 py-0.5 bg-primary-400 text-xs font-semibold text-white uppercase tracking-widest rounded-sm">
              Verified
            </span>
          )}
        </div>
      </div>

      {/* 2. Stars and Date */}
      <div className="flex justify-between items-center pl-11">
        <div className="flex items-center gap-4">
          <StarRating rating={rating} size={16} className="text-primary-500" />
          <span className="text-xs font-semibold text-zinc-400 tracking-widest">
            {new Date(date).toLocaleDateString('en-US', {
              month: '2-digit',
              day: '2-digit',
              year: 'numeric',
            })}
          </span>
        </div>
      </div>

      {/* 3. Comment Content */}
      <div className="mt-1 pl-11 flex flex-col gap-4">
        {title && (
          <h4 className="text-sm font-semibold text-zinc-900 uppercase tracking-tight">{title}</h4>
        )}
        <p className="text-sm text-zinc-900 leading-relaxed font-base">{comment}</p>

        {images.length > 0 && (
          <div className="flex flex-wrap gap-3 mt-2">
            {images.map((img, index) => (
              <div
                key={index}
                className="relative w-20 h-20 md:w-24 md:h-24 bg-zinc-50 border border-zinc-100 overflow-hidden cursor-zoom-in hover:border-primary-400 transition-colors"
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
