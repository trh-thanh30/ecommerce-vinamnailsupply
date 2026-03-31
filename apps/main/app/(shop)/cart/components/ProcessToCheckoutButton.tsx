'use client';

import React from 'react';
import { CreditCard } from 'lucide-react';
import { cn } from '@/lib/utils';
import Link from 'next/link';

import { useCart } from '@/app/hooks/useCart';

interface ProcessToCheckoutButtonProps {
  className?: string;
  showIcon?: boolean;
  variant?: 'solid' | 'outline';
}

const ProcessToCheckoutButton = ({
  className,
  showIcon = false,
  variant = 'solid',
}: ProcessToCheckoutButtonProps) => {
  const { selectedItemIds } = useCart();
  // If selectedItemIds is null (not yet initialized), it counts as "selected all" in our new logic
  const selectionCount = selectedItemIds === null ? 1 : (selectedItemIds || []).length;
  const hasSelection = selectionCount > 0;

  const baseStyles =
    'py-2.5 px-6 text-xs font-bold uppercase tracking-widest transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';

  const variants = {
    solid:
      'bg-[var(--primary-color)] text-white border-2 border-solid border-primary-400 hover:bg-[var(--fs-color-secondary)]',
    outline:
      'bg-white text-[var(--primary-color)] border-2 border-solid border-primary-400 hover:bg-[var(--primary-color)] hover:text-white',
  };

  const buttonStyles = cn(baseStyles, variants[variant]);

  if (!hasSelection) {
    return (
      <button className={cn(buttonStyles, className)} disabled>
        {showIcon && <CreditCard size={16} />}
        PROCEED TO CHECKOUT
      </button>
    );
  }

  return (
    <Link href="/checkout" className={cn(buttonStyles, className)}>
      {showIcon && <CreditCard size={16} />}
      PROCEED TO CHECKOUT
    </Link>
  );
};

export default ProcessToCheckoutButton;
