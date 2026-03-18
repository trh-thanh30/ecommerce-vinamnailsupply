'use client';

import React, { useState, useEffect } from 'react';
import { Heart } from 'lucide-react';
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
        <div className={cn('p-2 text-emerald/30', className)}>
          <Heart size={20} fill="none" strokeWidth={1.5} />
        </div>
      );
    }
    return (
      <div
        className={cn(
          'w-full h-11 text-[11px] font-bold uppercase tracking-widest border-2 border-emerald/20 bg-[#fff9f3] text-emerald/40 flex items-center justify-center gap-2 rounded-2xl',
          className,
        )}
      >
        <Heart size={16} fill="none" />
        Add to Wishlist
      </div>
    );
  }

  if (variant === 'minimal') {
    return (
      <button
        onClick={toggleWishlist}
        className={cn(
          'w-9 h-9 flex items-center justify-center rounded-full bg-white/90 backdrop-blur-md shadow-sm border border-[#eaddcf]/30 transition-all duration-300 hover:scale-110 active:scale-90 group/heart',
          isFavorite ? 'text-emerald' : 'text-emerald/40 hover:text-emerald',
          className,
        )}
      >
        <Heart
          size={18}
          fill={isFavorite ? 'currentColor' : 'none'}
          strokeWidth={1.2}
          className={cn(
            'transition-all duration-300',
            isFavorite ? 'fill-current' : 'group-hover/heart:fill-emerald/5',
          )}
        />
      </button>
    );
  }

  return (
    <button
      onClick={toggleWishlist}
      className={cn(
        'w-full h-11 transition-all duration-500 text-[10px] font-black uppercase tracking-[0.2em] rounded-2xl flex items-center justify-center gap-2 border-2',
        isFavorite
          ? 'bg-emerald/5 text-emerald border-emerald/20 hover:bg-emerald/10'
          : 'bg-white text-emerald border-emerald/10 hover:border-emerald/40 hover:shadow-lg hover:shadow-emerald/5',
        className,
      )}
    >
      <Heart
        size={14}
        fill={isFavorite ? 'currentColor' : 'none'}
        className={isFavorite ? 'fill-current' : ''}
      />
      {isFavorite ? 'In Wishlist' : 'Add to Wishlist'}
    </button>
  );
};

export default AddToWishlistButton;
