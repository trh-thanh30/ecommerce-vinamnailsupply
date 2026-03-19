'use client';

import React, { useState } from 'react';
import { ShoppingBasket, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useCart } from '@/app/hooks/useCart';
import { useRouter } from 'next/navigation';
import { useToast } from '@repo/shared';

interface AddToBasketButtonProps {
  product: {
    id: string;
    name: string;
    price: number;
    image: string;
  };
  quantity?: number;
  className?: string;
  showIcon?: boolean;
  variant?: 'solid' | 'outline' | 'minimal' | 'default';
}

const AddToBasketButton = ({
  product,
  quantity = 1,
  className,
  showIcon = false,
  variant = 'outline',
}: AddToBasketButtonProps) => {
  const { addItem } = useCart();
  const router = useRouter();
  const toast = useToast();
  const [isAddedLocally, setIsAddedLocally] = useState(false);

  const baseStyles =
    'py-1 text-[11px] uppercase tracking-[0.05em] transition-all duration-300 flex items-center justify-center gap-2 px-3 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';

  const variants = {
    solid:
      'bg-primary-pink text-white border-2 border-solid border-primary-pink hover:bg-secondary-pink',
    outline:
      'bg-white text-primary-pink border-2 border-solid border-primary-pink hover:bg-primary-pink hover:text-white',
    minimal: 'bg-transparent text-zinc-900 border-none hover:text-pink-500',
    default: 'bg-emerald text-white border-2 border-emerald hover:bg-emerald-light',
  };

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (isAddedLocally) {
      router.push('/cart');
    } else {
      addItem(product, quantity);
      setIsAddedLocally(true);
      toast.success(`${product.name} added to basket`);
    }
  };

  return (
    <button
      onClick={handleClick}
      className={cn(
        'relative overflow-hidden transition-all duration-500 ease-in-out px-6',
        isAddedLocally
          ? 'flex items-center justify-center text-[11px] font-bold text-[#2d4a8a] hover:text-pink-600 uppercase tracking-widest bg-transparent border-none shadow-none p-0 cursor-pointer'
          : cn(baseStyles, variants[variant as keyof typeof variants] || variants.outline),
        className,
      )}
    >
      {/* Container cho hiệu ứng trượt */}
      <div className="relative w-full h-full flex items-center justify-center">
        {/* Trạng thái ADD TO BASKET */}
        <div
          className={cn(
            'flex items-center justify-center gap-2 transition-all duration-500 absolute inset-0',
            isAddedLocally ? 'opacity-0 -translate-y-full' : 'opacity-100 translate-y-0',
          )}
        >
          {showIcon && <ShoppingBasket size={14} />}
          ADD TO BASKET
        </div>

        {/* Trạng thái VIEW BASKET */}
        <div
          className={cn(
            'flex items-center justify-center gap-2 transition-all duration-500 absolute inset-0',
            isAddedLocally ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-full',
          )}
        >
          VIEW BASKET
          <ArrowRight size={14} strokeWidth={2.5} />
        </div>
      </div>
    </button>
  );
};

export default AddToBasketButton;
