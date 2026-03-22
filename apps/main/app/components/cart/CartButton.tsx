'use client';

import { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { ReactNode } from 'react';

interface CartButtonProps {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  icon?: LucideIcon;
  variant?: 'outline' | 'ghost' | 'solid';
  disabled?: boolean;
  className?: string;
}

export default function CartButton({
  children,
  href,
  onClick,
  icon: Icon,
  variant = 'outline',
  disabled = false,
  className = '',
}: CartButtonProps) {
  const baseStyles =
    'flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-bold uppercase text-[10px] transition-all duration-300 ease-in-out cursor-pointer';

  const variants = {
    outline: 'text-zinc-900 hover:bg-zinc-900 hover:text-white',
    ghost: 'bg-gray-100 text-gray-400 cursor-not-allowed',
    solid: 'bg-zinc-900 text-white hover:bg-zinc-800',
  };

  const content = (
    <>
      {Icon && <Icon size={12} strokeWidth={3} />}
      {children}
    </>
  );

  const borderStyle = { border: '2px solid var(--color-primary-400)' };

  if (href && !disabled) {
    return (
      <Link
        href={href}
        className={`${baseStyles} ${variants.outline} ${className}`}
        style={borderStyle}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`${baseStyles} ${disabled ? variants.ghost : variants[variant]} ${className}`}
      style={disabled ? {} : borderStyle}
    >
      {content}
    </button>
  );
}
