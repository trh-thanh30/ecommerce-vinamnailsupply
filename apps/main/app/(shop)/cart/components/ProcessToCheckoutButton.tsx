'use client';

import React from 'react';
import { CreditCard } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import { useCart } from '@/app/hooks/useCart';
import { useAuthStore } from '@/app/(shop)/store/useAuthStore';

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
  const { getSelectedItemCount } = useCart();
  const { isAuthenticated, setShowAuthModal } = useAuthStore();
  const router = useRouter();
  const selectionCount = getSelectedItemCount();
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

  const handleCheckout = () => {
    if (!isAuthenticated) {
      setShowAuthModal(true);
      return;
    }
    router.push('/checkout');
  };

  if (!hasSelection) {
    return (
      <button className={cn(buttonStyles, className)} disabled>
        {showIcon && <CreditCard size={16} />}
        PROCEED TO CHECKOUT
      </button>
    );
  }

  return (
    <button onClick={handleCheckout} className={cn(buttonStyles, className)}>
      {showIcon && <CreditCard size={16} />}
      PROCEED TO CHECKOUT
    </button>
  );
};

export default ProcessToCheckoutButton;
