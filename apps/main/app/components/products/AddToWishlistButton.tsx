'use client';

import { useWishlist } from '@/app/hooks/useWishlist';
import { cn } from '@/lib/utils';
import { Heart, Loader2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';

interface AddToWishlistButtonProps {
  product: {
    id: string;
    name: string;
    price: number;
    image: string;
    variant_id?: string;
  };
  className?: string;
  variant?: 'outline' | 'minimal';
}

export type WishlistButtonController = Pick<
  ReturnType<typeof useWishlist>,
  'addItem' | 'removeItem' | 'isInWishlist' | 'isItemPending'
>;

type ControlledAddToWishlistButtonProps = AddToWishlistButtonProps & {
  controller: WishlistButtonController;
};

export const ControlledAddToWishlistButton = ({
  product,
  className,
  variant = 'outline',
  controller,
}: ControlledAddToWishlistButtonProps) => {
  const [mounted, setMounted] = useState(false);
  const { addItem, removeItem, isInWishlist, isItemPending } = controller;

  useEffect(() => {
    setMounted(true);
  }, []);

  const isFavorite = mounted ? isInWishlist(product.id, product.variant_id) : false;
  const isRefreshing = isItemPending(product.id, product.variant_id);

  const toggleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (isFavorite) {
      await removeItem(product.id, product.variant_id);
    } else {
      await addItem(product, product.variant_id);
    }
  };

  if (!mounted) {
    if (variant === 'minimal') {
      return (
        <div className={cn('p-2 ', className)}>
          <Heart size={20} fill="none" strokeWidth={1.5} className="text-zinc-400" />
        </div>
      );
    }
    return (
      <div
        className={cn(
          'w-full h-11 text-sm font-medium uppercase tracking-widest  bg-[#fff9f3]  flex items-center justify-center gap-2 rounded-2xl text-zinc-400',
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
        disabled={isRefreshing}
        aria-label={
          isFavorite ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`
        }
        title={isFavorite ? 'Remove from wishlist' : 'Add to wishlist'}
        className={cn(
          'group/heart flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow-xs transition-colors duration-200',
          isFavorite
            ? 'text-primary-400'
            : 'text-zinc-400 hover:border-primary-400 hover:text-primary-400',
          isRefreshing && 'opacity-70 cursor-not-allowed',
          className,
        )}
      >
        {isRefreshing ? (
          <Loader2 size={18} className="animate-spin text-primary-400" />
        ) : (
          <Heart
            size={18}
            fill={isFavorite ? 'currentColor' : 'none'}
            strokeWidth={1.2}
            className={cn(
              'transition-[transform,color,fill] duration-200 ease-out group-hover/heart:scale-105 group-active/heart:scale-95',
              isFavorite && 'fill-current',
              !isFavorite && 'group-hover/heart:fill-primary-400',
            )}
          />
        )}
      </button>
    );
  }

  return (
    <button
      onClick={toggleWishlist}
      aria-label={
        isFavorite ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`
      }
      className={cn(
        'w-full h-11 transition-all duration-500 text-[10px] font-medium uppercase tracking-[0.2em] rounded-2xl flex items-center justify-center gap-2',
        isFavorite
          ? 'bg-primary-400  hover:bg-primary-400'
          : 'bg-white   hover:shadow-lg hover:shadow-primary-400',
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

const AddToWishlistButton = (props: AddToWishlistButtonProps) => {
  const controller = useWishlist();

  return <ControlledAddToWishlistButton {...props} controller={controller} />;
};

export default AddToWishlistButton;
