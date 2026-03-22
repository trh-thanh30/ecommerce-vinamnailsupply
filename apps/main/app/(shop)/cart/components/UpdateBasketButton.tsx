'use client';

import React from 'react';
import { RotateCw } from 'lucide-react';
import { cn } from '@/lib/utils';

interface UpdateBasketButtonProps {
  className?: string;
  showIcon?: boolean;
  variant?: 'solid' | 'outline';
  onClick?: () => void;
  disabled?: boolean;
}

const UpdateBasketButton = ({
  className,
  showIcon = true,
  variant = 'solid',
  onClick,
  disabled = false,
}: UpdateBasketButtonProps) => {
  const baseStyles =
    'py-2.5 px-6 text-xs font-bold uppercase tracking-widest transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';

  const variants = {
    solid:
      'bg-[var(--primary-color)] text-white border-2 border-solid border-color-primary-400 hover:bg-[var(--fs-color-secondary)]',
    outline:
      'bg-white text-[var(--primary-color)] border-2 border-solid border-color-primary-400 hover:bg-[var(--primary-color)] hover:text-white',
  };

  const buttonStyles = cn(baseStyles, variants[variant]);

  return (
    <button onClick={onClick} disabled={disabled} className={cn(buttonStyles, className)}>
      {showIcon && <RotateCw size={14} className={disabled ? '' : 'animate-spin-slow'} />}
      UPDATE BASKET
    </button>
  );
};

export default UpdateBasketButton;
