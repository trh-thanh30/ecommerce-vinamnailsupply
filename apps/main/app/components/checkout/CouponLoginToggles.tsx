'use client';

import { cn } from '@/lib/utils';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@repo/ui/accordion';
import { Loader2, Tag } from 'lucide-react';
import { useState, type ElementType, type ReactNode } from 'react';

export function CustomToggleCard({
  icon: Icon,
  title,
  linkText,
  children,
  isOpen,
  onToggle,
  id,
  className,
  contentClassName,
  duration = 500,
}: {
  icon: ElementType;
  title: string;
  linkText: string;
  children?: ReactNode;
  isOpen?: boolean;
  onToggle: () => void;
  id?: string;
  className?: string;
  contentClassName?: string;
  duration?: number;
}) {
  return (
    <Accordion
      id={id}
      type="single"
      collapsible
      value={isOpen ? 'details' : ''}
      onValueChange={onToggle}
    >
      <AccordionItem
        value="details"
        className={cn(
          'border border-primary-100 bg-white transition-colors hover:border-primary-500 data-[state=open]:border-primary-500',
          className,
        )}
      >
        <AccordionTrigger className="group cursor-pointer bg-white p-6 text-primary-400 focus-visible:ring-primary-500 hover:text-primary-500 data-[state=open]:border-b data-[state=open]:border-primary-100 data-[state=open]:text-primary-500 [&>svg]:duration-300 motion-reduce:[&>svg]:transition-none">
          <span className="flex items-center gap-5">
            <span className="rounded-full bg-primary-50 p-3">
              <Icon size={20} aria-hidden="true" />
            </span>
            <span className="text-xs font-medium uppercase tracking-[0.2em] text-zinc-500 transition-colors group-hover:text-primary-500 group-data-[state=open]:text-primary-500">
              {title}
              <span className="ml-1 hidden text-primary-400 group-hover:text-primary-500 group-data-[state=open]:text-primary-500 sm:inline">
                {linkText}
              </span>
            </span>
          </span>
        </AccordionTrigger>
        <AccordionContent
          className={cn('bg-white p-6', contentClassName)}
          style={{ animationDuration: `${duration}ms` }}
        >
          {children}
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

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
              className="w-full bg-white border border-zinc-200 p-3 rounded-none focus:outline-none focus:border-primary-500 focus:ring-0 transition-all text-sm font-medium placeholder:text-zinc-300"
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
