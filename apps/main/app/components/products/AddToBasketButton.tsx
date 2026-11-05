'use client';

import React, { useState } from 'react';
import { ShoppingBasket, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useCart } from '@/app/hooks/useCart';
import { useRouter } from 'next/navigation';

export interface AddToBasketButtonProps {
  product: {
    id: string;
    name: string;
    price: number;
    image: string;
    variant_id?: string;
  };
  quantity?: number;
  className?: string;
  showIcon?: boolean;
  variant?: 'solid' | 'outline' | 'minimal' | 'default';
  disabled?: boolean;
  disabledLabel?: string;
}

export type CartButtonController = Pick<ReturnType<typeof useCart>, 'addItem' | 'isItemAdding'>;

type ControlledAddToBasketButtonProps = AddToBasketButtonProps & {
  controller: CartButtonController;
};

export const ControlledAddToBasketButton = ({
  product,
  quantity = 1,
  className,
  showIcon = false,
  variant = 'outline',
  disabled = false,
  disabledLabel = 'OUT OF STOCK',
  controller,
}: ControlledAddToBasketButtonProps) => {
  const { addItem, isItemAdding } = controller;
  const router = useRouter();
  const [isAddedLocally, setIsAddedLocally] = useState(false);
  const isAdding = isItemAdding(product.id, product.variant_id);

  const baseStyles =
    'py-1 text-[11px] uppercase tracking-[0.05em] transition-all duration-300 flex items-center justify-center gap-2 px-3 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';

  const variants = {
    solid: 'bg-primary-400 text-white border border-solid  hover:bg-primary-400',
    outline:
      'bg-white text-primary-400 border border-solid border-primary-400 hover:bg-primary-400 hover:text-white transition-all duration-300',
    minimal: 'bg-transparent text-zinc-900 border-none hover:text-primary-400',
    default:
      'bg-primary-400 text-white border border-solid border-primary-400 hover:bg-primary-400',
  };

  const handleClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (disabled && !isAddedLocally) {
      return;
    }

    if (isAddedLocally) {
      router.push('/cart');
    } else {
      try {
        const result = await addItem(product, quantity);
        if (result) {
          setIsAddedLocally(true);
        }
      } catch {
        // Error is handled in useCart toast
      }
    }
  };

  return (
    <button
      onClick={handleClick}
      disabled={(isAdding || disabled) && !isAddedLocally}
      className={cn(
        'relative overflow-hidden transition-all duration-500 ease-in-out',
        !isAddedLocally && [
          baseStyles,
          variants[variant as keyof typeof variants] || variants.outline,
          'px-6',
        ],
        className,
        isAddedLocally && 'p-0 m-0 border-0 bg-primary-400 rounded-none shadow-none text-white',
      )}
    >
      {/* Container cho hiệu ứng trượt */}
      <div className="relative w-full h-full flex items-center justify-center ">
        {/* Trạng thái ADD TO BASKET */}
        <div
          className={cn(
            'flex items-center justify-center gap-2 transition-all duration-500 absolute inset-0 ',
            isAddedLocally ? 'opacity-0 -translate-y-full' : 'opacity-100 translate-y-0',
          )}
        >
          {!disabled && showIcon && <ShoppingBasket size={14} />}
          {disabled ? disabledLabel : 'ADD TO CART'}
        </div>

        {/* Trạng thái VIEW BASKET */}
        <div
          className={cn(
            'flex items-center justify-center gap-2 transition-all duration-500 absolute inset-0 text-primary-50 bg-primary-400 border-none rounded-none!',
            isAddedLocally ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-full',
          )}
        >
          VIEW CART
          <ArrowRight size={14} strokeWidth={2.5} />
        </div>
      </div>
    </button>
  );
};

const AddToBasketButton = (props: AddToBasketButtonProps) => {
  const controller = useCart();

  return <ControlledAddToBasketButton {...props} controller={controller} />;
};

export default AddToBasketButton;
