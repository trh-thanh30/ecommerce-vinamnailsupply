'use client';

import Link from 'next/link';
import { Search } from 'lucide-react';

import { cn } from '@/lib/utils';

interface ProductNotFoundStateProps {
  actionHref?: string;
  actionLabel: string;
  className?: string;
  message?: string;
  onAction?: () => void;
  title?: string;
}

export default function ProductNotFoundState({
  actionHref,
  actionLabel,
  className,
  message = 'The product you are looking for does not exist or has been removed.',
  onAction,
  title = 'Product Not Found !',
}: ProductNotFoundStateProps) {
  const actionClassName = cn(
    'mt-2 inline-flex items-center justify-center transition-all',
    className,
  );

  return (
    <div className="flex min-h-[50vh] w-full flex-col items-center justify-center px-6 py-10 text-center">
      <div className="flex w-full max-w-2xl flex-col items-center rounded-[28px] border border-primary-100 bg-white px-8 py-12 shadow-[0_20px_60px_-35px_rgba(244,114,182,0.45)]">
        <div className="relative mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-primary-100 bg-white text-primary-400 shadow-[0_16px_40px_-28px_rgba(244,114,182,0.95)]">
          <Search size={30} strokeWidth={1.8} />
          <span className="absolute bottom-2 right-2 h-3 w-3 rounded-full bg-primary-400" />
        </div>
        <h2 className="text-2xl font-semibold tracking-tight text-primary-500 sm:text-3xl">
          {title}
        </h2>
        <div className="my-5 h-px w-20 bg-primary-200" />
        <p className="max-w-xl text-sm leading-7 text-zinc-500 sm:text-base">{message}</p>

        {actionHref ? (
          <Link href={actionHref} onClick={onAction} className={actionClassName}>
            {actionLabel}
          </Link>
        ) : (
          <button type="button" onClick={onAction} className={actionClassName}>
            {actionLabel}
          </button>
        )}
      </div>
    </div>
  );
}
