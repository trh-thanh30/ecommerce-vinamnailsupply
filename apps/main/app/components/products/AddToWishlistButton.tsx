'use client';

import React, { useState, useEffect } from 'react';
import { Star } from 'lucide-react';
import { cn } from '../../../lib/utils';
import { useWishlist } from '../../hooks/useWishlist';

interface AddToWishlistButtonProps {
  product: {
    id: string;
    name: string;
    price: number;
    image: string;
  };
  className?: string;
  variant?: 'outline' | 'minimal';
}

const AddToWishlistButton = ({
  product,
  className,
  variant = 'outline',
}: AddToWishlistButtonProps) => {
  const [mounted, setMounted] = useState(false);
  const { addItem, removeItem, isInWishlist } = useWishlist();

  // Ensure the client-side store is loaded before showing the state
  useEffect(() => {
    setMounted(true);
  }, []);

  const isFavorite = mounted ? isInWishlist(product.id) : false;

  const toggleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (isFavorite) {
      removeItem(product.id);
    } else {
      addItem(product);
    }
  };

  if (!mounted) {
    if (variant === 'minimal') {
      return (
        <div className={cn('p-2 text-zinc-400', className)}>
          <Star size={20} fill="none" strokeWidth={2} />
        </div>
      );
    }
    return (
      <div
        className={cn(
          'w-full h-11 text-[11px] font-bold uppercase tracking-wider border-2 border-solid bg-white text-(--primary-color) border-primary-pink flex items-center justify-center gap-2',
          className,
        )}
      >
        <Star size={14} fill="none" />
        Add to Wishlist
      </div>
    );
  }

  if (variant === 'minimal') {
    return (
      <button
        onClick={toggleWishlist}
        className={cn(
          'flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95',
          isFavorite ? 'text-pink-500' : 'text-zinc-400 hover:text-pink-400',
          className,
        )}
      >
        <Star
          size={20}
          fill={isFavorite ? 'currentColor' : 'none'}
          strokeWidth={isFavorite ? 0 : 2}
        />
      </button>
    );
  }

  return (
    <button
      onClick={toggleWishlist}
      className={cn(
        'w-full h-11 transition-all duration-300 text-[11px] font-bold uppercase tracking-wider rounded-none flex items-center justify-center gap-2 border-2 border-solid',
        isFavorite
          ? 'bg-pink-50 text-pink-600 border-pink-200 hover:bg-white hover:border-pink-500'
          : 'bg-white text-(--primary-color) border-primary-pink hover:bg-(--primary-color) hover:text-white',
        className,
      )}
    >
      <Star size={14} fill={isFavorite ? 'currentColor' : 'none'} />
      {isFavorite ? 'In Wishlist' : 'Add to Wishlist'}
    </button>
  );
};

export default AddToWishlistButton;
