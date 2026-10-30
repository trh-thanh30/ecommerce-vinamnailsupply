'use client';

import type { PaymentMethodIcon } from '@/app/constants/icons';
import { cn } from '@/lib/utils';
import { Check, CreditCard, HandCoins } from 'lucide-react';
import Image from 'next/image';
import type { KeyboardEvent, ReactNode } from 'react';

interface ToggleCardProps {
  id: string;
  title: string;
  description: string;
  notice?: ReactNode;
  icons?: PaymentMethodIcon[];
  isSelected: boolean;
  disabled?: boolean;
  disabledReason?: string;
  onSelect: (id: string) => void;
}

export default function ToggleCard({
  id,
  title,
  description,
  notice,
  icons,
  isSelected,
  disabled = false,
  disabledReason,
  onSelect,
}: ToggleCardProps) {
  const handleSelect = () => {
    if (!disabled) onSelect(id);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled || (event.key !== 'Enter' && event.key !== ' ')) return;

    event.preventDefault();
    onSelect(id);
  };

  return (
    <div
      role="radio"
      aria-checked={isSelected}
      aria-disabled={disabled}
      tabIndex={disabled ? -1 : 0}
      onClick={handleSelect}
      onKeyDown={handleKeyDown}
      className={cn(
        'group relative cursor-pointer overflow-hidden rounded-md border transition-all duration-300',
        disabled
          ? 'cursor-not-allowed border-zinc-200 bg-zinc-50/70'
          : isSelected
            ? 'border-primary-500 bg-white shadow-sm shadow-primary-50'
            : 'border-primary-100 bg-white text-zinc-600 hover:border-primary-500',
      )}
    >
      <div className="flex items-start gap-3 p-5">
        <span
          aria-hidden="true"
          className={cn(
            'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors duration-300',
            disabled
              ? 'border-zinc-200 text-transparent'
              : isSelected
                ? 'border-primary-500 bg-primary-500 text-white'
                : 'border-zinc-300 text-transparent group-hover:border-primary-400',
          )}
        >
          <Check className="h-2.5 w-2.5" strokeWidth={3} />
        </span>

        <div
          className={cn(
            'mt-0.5 p-0 transition-colors duration-300',
            disabled
              ? 'text-zinc-300'
              : isSelected
                ? 'text-primary-500'
                : 'text-zinc-400 group-hover:text-primary-500',
          )}
        >
          {id === 'STRIPE' ? <CreditCard size={18} /> : <HandCoins size={18} />}
        </div>

        <div className="min-w-0 grow">
          <div className="mb-1 flex items-center justify-between">
            <p
              className={cn(
                'text-xs font-medium uppercase tracking-widest transition-colors duration-300',
                disabled
                  ? 'text-zinc-400'
                  : isSelected
                    ? 'text-primary-500'
                    : 'text-zinc-500 group-hover:text-gray-900',
              )}
            >
              {title}
            </p>
          </div>

          <p
            className={cn(
              'text-[12px] font-medium transition-all duration-500 leading-relaxed',
              isSelected ? 'text-zinc-500' : 'text-zinc-400 group-hover:text-zinc-500',
            )}
          >
            {description}
          </p>

          {disabledReason && (
            <p className="mt-1 text-[12px] font-medium leading-relaxed text-zinc-600">
              {disabledReason}
            </p>
          )}

          <div
            className={cn(
              'grid transition-all duration-500 ease-in-out',
              isSelected && icons?.length
                ? 'grid-rows-[1fr] opacity-100 mt-4 pt-4 border-t border-zinc-100'
                : 'grid-rows-[0fr] opacity-0',
            )}
          >
            <div className="overflow-hidden">
              <div className="flex gap-2">
                {icons?.map((item) => (
                  <div
                    key={item.label}
                    className={cn(
                      'flex h-9 min-w-14 items-center justify-center transition-all duration-700 delay-100',
                      isSelected ? 'translate-y-0 scale-100' : 'translate-y-4 scale-90',
                    )}
                    aria-label={item.label}
                    title={item.label}
                  >
                    <Image
                      src={item.src}
                      alt={item.label}
                      width={68}
                      height={34}
                      className="h-8 w-auto object-contain"
                      quality={100}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {notice && (
        <div className="border-t border-primary-100 bg-primary-50/30 px-5 py-3.5">{notice}</div>
      )}
    </div>
  );
}
