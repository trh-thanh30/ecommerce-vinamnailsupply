'use client';

import { cn } from '@/lib/utils';
import { ChevronDown, Tag } from 'lucide-react';
import React, { useState } from 'react';

const CustomToggleCard = ({
  icon: Icon,
  title,
  linkText,
  children,
  isOpen,
  onToggle,
}: {
  icon: React.ElementType;
  title: string;
  linkText: string;
  children: React.ReactNode;
  isOpen: boolean;
  onToggle: () => void;
}) => (
  <div className="animate-in fade-in slide-in-from-top-4 duration-700">
    {/* Toggle Header */}
    <div
      onClick={onToggle}
      className={cn(
        'flex items-center justify-between p-5 border cursor-pointer transition-all duration-300 group bg-white',
        isOpen ? 'border-primary-500' : 'border-zinc-100 hover:border-primary-500',
      )}
    >
      <div className="flex items-center gap-4">
        <Icon
          size={18}
          className={cn(
            'transition-colors',
            isOpen ? 'text-primary-500' : 'text-zinc-400 group-hover:text-primary-500',
          )}
        />
        <div>
          <p
            className={cn(
              'text-[11px] font-semibold uppercase tracking-widest transition-colors',
              isOpen ? 'text-primary-500' : 'text-zinc-500 group-hover:text-primary-500',
            )}
          >
            {title} <span className="text-primary-400 ml-1">{linkText}</span>
          </p>
        </div>
      </div>
      <ChevronDown
        size={18}
        className={cn(
          'transition-all duration-300',
          isOpen ? 'rotate-180 text-gray-900' : 'text-zinc-300 group-hover:text-gray-900',
        )}
      />
    </div>

    {/* Expandable Content */}
    <div
      className={cn(
        'overflow-hidden transition-all duration-500 ease-in-out border-x border-b border-zinc-100 bg-white',
        isOpen
          ? 'max-h-125 opacity-100 p-6 visible'
          : 'max-h-0 opacity-0 p-0 invisible border-none',
      )}
    >
      {children}
    </div>
  </div>
);

export default function CouponLoginToggles({
  onApplyCoupon,
}: {
  onApplyCoupon: (code: string) => void;
}) {
  const [isCouponOpen, setIsCouponOpen] = useState(false);
  const [couponInput, setCouponInput] = useState('');

  return (
    <div className="space-y-2 mb-2">
      <CustomToggleCard
        icon={Tag}
        title="Have a coupon?"
        linkText="Click here to enter your code"
        isOpen={isCouponOpen}
        onToggle={() => setIsCouponOpen(!isCouponOpen)}
      >
        <div className="flex gap-3 max-w-md">
          <div className="grow space-y-1.5">
            <label className="text-xs font-semibold text-zinc-500 uppercase tracking-widest">
              Coupon code
            </label>
            <input
              className="w-full bg-white border border-zinc-200 p-3 rounded-none focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/20 transition-all text-sm font-medium placeholder:text-zinc-300"
              placeholder="Coupon code"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
            />
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => onApplyCoupon(couponInput)}
              className="bg-primary-500 hover:cursor-pointer text-white px-8 py-3 rounded-none font-semibold uppercase text-xs tracking-widest hover:bg-primary-500 transition-all h-11.5"
            >
              Apply
            </button>
          </div>
        </div>
      </CustomToggleCard>
    </div>
  );
}
