'use client';

import { cn } from '@/lib/utils';
import { ChevronDown, Loader2, Tag } from 'lucide-react';
import React, { useState } from 'react';

export const CustomToggleCard = ({
  icon: Icon,
  title,
  linkText,
  children,
  isOpen,
  onToggle,
  id,
  isStatic = false,
}: {
  icon: React.ElementType;
  title: string;
  linkText: string;
  children?: React.ReactNode;
  isOpen?: boolean;
  onToggle: () => void;
  id?: string;
  isStatic?: boolean;
}) => (
  <div id={id} className="animate-in fade-in slide-in-from-top-4 duration-700">
    {/* Toggle Header */}
    <div
      onClick={onToggle}
      className={cn(
        'flex items-center justify-between p-6 border cursor-pointer transition-all duration-500 group bg-white',
        !isStatic && isOpen ? 'border-primary-400' : 'border-primary-100 hover:border-primary-400',
      )}
    >
      <div className="flex items-center gap-5">
        <div
          className={cn(
            'p-3 rounded-full transition-all duration-500 bg-primary-50',
            !isStatic && isOpen
              ? 'text-primary-400'
              : 'text-primary-400 group-hover:text-primary-500',
          )}
        >
          <Icon size={20} />
        </div>
        <div>
          <p
            className={cn(
              'text-xs font-medium uppercase tracking-[0.2em] transition-all duration-400',
              !isStatic && isOpen
                ? 'text-primary-500'
                : 'text-zinc-500 group-hover:text-primary-500',
            )}
          >
            {title} <span className="text-primary-400 ml-1 hidden sm:inline">{linkText}</span>
          </p>
        </div>
      </div>
      {!isStatic && (
        <ChevronDown
          size={18}
          className={cn(
            'transition-all duration-300',
            isOpen
              ? 'rotate-180 text-primary-500'
              : 'text-primary-400 group-hover:text-primary-500',
          )}
        />
      )}
    </div>

    {/* Expandable Content */}
    {!isStatic && children && (
      <div
        className={cn(
          'overflow-hidden border-x border-b border-primary-100 bg-white transition-all duration-500 ease-in-out',
          isOpen
            ? 'max-h-[800px] opacity-100 p-6 visible'
            : 'max-h-0 opacity-0 p-0 invisible border-none',
        )}
      >
        {children}
      </div>
    )}
  </div>
);

export default function CouponLoginToggles({
  onApplyCoupon,
  disabledReason,
  isApplying = false,
  appliedCouponCode,
}: {
  onApplyCoupon: (code: string) => void | Promise<void>;
  disabledReason?: string;
  isApplying?: boolean;
  appliedCouponCode?: string;
}) {
  const [isCouponOpen, setIsCouponOpen] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const normalizedInput = couponInput.trim().toLowerCase();
  const normalizedAppliedCode = appliedCouponCode?.trim().toLowerCase();
  const isAppliedCode = Boolean(normalizedInput && normalizedInput === normalizedAppliedCode);
  const isApplyDisabled =
    Boolean(disabledReason) || isApplying || !normalizedInput || isAppliedCode;

  return (
    <div className="shadow-sm shadow-primary-50">
      <CustomToggleCard
        icon={Tag}
        title="Have a coupon?"
        linkText="Click here to enter your code"
        isOpen={isCouponOpen}
        onToggle={() => setIsCouponOpen(!isCouponOpen)}
      >
        <div className="flex gap-3 max-w-md">
          <div className="grow space-y-1.5">
            <label className="text-xs font-medium text-zinc-500 uppercase tracking-widest">
              Coupon code
            </label>
            <input
              className="w-full bg-white border border-zinc-200 p-3 rounded-none focus:outline-none focus:border-primary-400 focus:ring-1 focus:ring-primary-400/20 transition-all text-sm font-medium placeholder:text-zinc-300"
              placeholder="Coupon code"
              value={couponInput}
              disabled={Boolean(disabledReason) || isApplying}
              onChange={(e) => setCouponInput(e.target.value)}
            />
            {disabledReason && (
              <p className="text-xs font-medium text-rose-600">{disabledReason}</p>
            )}
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => onApplyCoupon(couponInput)}
              disabled={isApplyDisabled}
              className="relative inline-flex h-11.5 w-34 items-center justify-center overflow-hidden bg-primary-400 px-8 py-3 text-xs font-medium uppercase tracking-widest text-white transition-colors hover:cursor-pointer hover:bg-primary-500 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-500"
            >
              <span
                className={cn(
                  'absolute inset-0 flex items-center justify-center gap-2 transition-opacity duration-150',
                  isApplying ? 'opacity-100' : 'opacity-0',
                )}
              >
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Applying
              </span>
              <span
                className={cn(
                  'absolute inset-0 flex items-center justify-center transition-opacity duration-150',
                  isApplying ? 'opacity-0' : 'opacity-100',
                )}
              >
                {isAppliedCode ? 'Applied' : 'Apply'}
              </span>
            </button>
          </div>
        </div>
      </CustomToggleCard>
    </div>
  );
}
