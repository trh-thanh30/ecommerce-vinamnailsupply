'use client';

import { cn } from '@/lib/utils';
import { CheckCircle2, Circle, CreditCard, HandCoins } from 'lucide-react';
import Image from 'next/image';

interface ToggleCardProps {
  id: string;
  title: string;
  description: string;
  icons?: string[];
  isSelected: boolean;
  disabled?: boolean;
  disabledReason?: string | null;
  onSelect: (id: string) => void;
}

export default function ToggleCard({
  id,
  title,
  description,
  icons,
  isSelected,
  disabled = false,
  disabledReason,
  onSelect,
}: ToggleCardProps) {
  return (
    <div
      onClick={() => {
        if (!disabled) onSelect(id);
      }}
      className={cn(
        'relative transition-all duration-500 overflow-hidden border rounded-none group',
        disabled ? 'cursor-not-allowed opacity-55' : 'cursor-pointer',
        isSelected
          ? 'border-primary-500 bg-white shadow-sm shadow-primary-500/10'
          : 'bg-white border-zinc-100 text-zinc-600 hover:border-primary-500',
      )}
    >
      <div className="p-5 flex items-start gap-4">
        <div
          className={cn(
            'p-0 transition-all duration-500',
            isSelected ? 'text-primary-500 scale-110' : 'text-zinc-400 group-hover:text-gray-900',
          )}
        >
          {id === 'STRIPE' ? <CreditCard size={20} /> : <HandCoins size={20} />}
        </div>

        <div className="grow">
          <div className="flex items-center justify-between mb-1">
            <p
              className={cn(
                'text-xs font-bold uppercase tracking-widest transition-colors duration-300',
                isSelected ? 'text-primary-500' : 'text-zinc-500 group-hover:text-gray-900',
              )}
            >
              {title}
            </p>
            <div className="relative">
              <Circle
                size={18}
                className={cn(
                  'transition-all duration-500',
                  isSelected
                    ? 'text-gray-900 opacity-0 scale-0'
                    : 'text-zinc-200 group-hover:text-zinc-400',
                )}
              />
              <CheckCircle2
                size={18}
                className={cn(
                  'absolute inset-0 text-primary-500 transition-all duration-500',
                  isSelected ? 'opacity-100 scale-100 rotate-0' : 'opacity-0 scale-50 -rotate-12',
                )}
              />
            </div>
          </div>

          <p
            className={cn(
              'text-[11px] font-medium transition-all duration-500 leading-relaxed',
              isSelected ? 'text-zinc-500' : 'text-zinc-400 group-hover:text-zinc-500',
            )}
          >
            {description}
          </p>
          {disabled && disabledReason && (
            <p className="mt-2 text-[11px] font-semibold text-amber-700 leading-relaxed">
              {disabledReason}
            </p>
          )}

          <div
            className={cn(
              'grid transition-all duration-500 ease-in-out',
              isSelected && icons
                ? 'grid-rows-[1fr] opacity-100 mt-4 pt-4 border-t border-zinc-100'
                : 'grid-rows-[0fr] opacity-0',
            )}
          >
            <div className="overflow-hidden">
              <div className="flex gap-2">
                {icons?.map((icon, idx) => (
                  <div
                    key={idx}
                    className={cn(
                      'h-5 w-8 relative opacity-80 transition-all duration-700 delay-100',
                      isSelected ? 'translate-y-0 scale-100' : 'translate-y-4 scale-90',
                    )}
                  >
                    <Image src={icon} alt="card-icon" fill className="object-contain" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
