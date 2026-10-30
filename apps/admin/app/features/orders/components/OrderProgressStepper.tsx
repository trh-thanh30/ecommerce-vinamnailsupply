'use client';

import { cn } from '@repo/ui/lib/utils';
import { formatDate } from '@repo/shared';
import { Check, CircleDot, X } from 'lucide-react';
import type { OrderStatus } from '@repo/shared';

interface Step {
  label: string;
  statuses: OrderStatus[];
  getTimestamp: (timestamps: OrderProgressTimestamps) => string | null | undefined;
}

const STEPS_SHIPPING: Step[] = [
  { label: 'Placed', statuses: ['PENDING'], getTimestamp: (timestamps) => timestamps.createdAt },
  {
    label: 'Confirmed',
    statuses: ['CONFIRMED', 'PROCESSING'],
    getTimestamp: (timestamps) => timestamps.confirmedAt,
  },
  { label: 'Shipping', statuses: ['SHIPPING'], getTimestamp: (timestamps) => timestamps.shippedAt },
  {
    label: 'Delivered',
    statuses: ['DELIVERED'],
    getTimestamp: (timestamps) => timestamps.deliveredAt,
  },
  {
    label: 'Completed',
    statuses: ['DELIVERED'],
    getTimestamp: (timestamps) => timestamps.deliveredAt,
  },
];

const STEPS_PICKUP: Step[] = [
  { label: 'Placed', statuses: ['PENDING'], getTimestamp: (timestamps) => timestamps.createdAt },
  {
    label: 'Confirmed',
    statuses: ['CONFIRMED'],
    getTimestamp: (timestamps) => timestamps.confirmedAt,
  },
  {
    label: 'Preparing',
    statuses: ['PROCESSING'],
    getTimestamp: (timestamps) => timestamps.updatedAt,
  },
  {
    label: 'Picked Up',
    statuses: ['DELIVERED'],
    getTimestamp: (timestamps) => timestamps.deliveredAt,
  },
];

function getStepIndexShipping(status: OrderStatus): number {
  if (status === 'PENDING') return 0;
  if (status === 'CONFIRMED' || status === 'PROCESSING') return 1;
  if (status === 'SHIPPING') return 2;
  if (status === 'DELIVERED') return 4; // jump to last (Completed)
  return -1; // CANCELLED / REFUNDED
}

function getStepIndexPickup(status: OrderStatus): number {
  if (status === 'PENDING') return 0;
  if (status === 'CONFIRMED') return 1;
  if (status === 'PROCESSING') return 2;
  if (status === 'DELIVERED') return 3;
  return -1;
}

interface OrderProgressTimestamps {
  createdAt: string;
  confirmedAt?: string | null;
  shippedAt?: string | null;
  deliveredAt?: string | null;
  updatedAt?: string | null;
}

interface OrderProgressStepperProps {
  status: OrderStatus;
  fulfillmentMethod?: 'SHIPPING' | 'PICKUP';
  createdAt: string;
  confirmedAt?: string | null;
  shippedAt?: string | null;
  deliveredAt?: string | null;
  updatedAt?: string | null;
  className?: string;
}

export function OrderProgressStepper({
  status,
  fulfillmentMethod = 'SHIPPING',
  createdAt,
  confirmedAt,
  shippedAt,
  deliveredAt,
  updatedAt,
  className,
}: OrderProgressStepperProps) {
  const isPickup = fulfillmentMethod === 'PICKUP';
  const STEPS = isPickup ? STEPS_PICKUP : STEPS_SHIPPING;
  const currentStep = isPickup ? getStepIndexPickup(status) : getStepIndexShipping(status);
  const isCancelled =
    (status as string) === 'CANCELLED' ||
    (status as string) === 'REFUNDED' ||
    (status as string) === 'PARTIALLY_REFUNDED';
  const timestamps = {
    createdAt,
    confirmedAt,
    shippedAt,
    deliveredAt,
    updatedAt,
  };

  if (isCancelled) {
    return (
      <div
        className={cn(
          'flex items-center gap-3 rounded-2xl border border-rose-100 bg-rose-50/70 px-5 py-4 shadow-sm',
          className,
        )}
      >
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-rose-500 shadow-sm shadow-rose-200">
          <X className="h-3.5 w-3.5 text-white" strokeWidth={3} />
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-semibold text-rose-700">
            {status === 'CANCELLED' ? 'Order has been cancelled' : 'Order has been refunded'}
          </span>
          <span className="text-xs font-medium text-rose-500/80">
            {formatDate(updatedAt || createdAt, { showTime: true })}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn('rounded-2xl border border-border/70 bg-white px-5 py-4 shadow-sm', className)}
    >
      <div className="flex min-w-full items-start overflow-x-auto pb-1">
        {STEPS.map((step, index) => {
          const isFinalCompleted = status === 'DELIVERED' && index === currentStep;
          const isCompleted = index < currentStep || isFinalCompleted;
          const isActive = index === currentStep && !isFinalCompleted;
          const isLast = index === STEPS.length - 1;
          const timestamp = step.getTimestamp(timestamps);
          const shouldShowTimestamp = Boolean(timestamp && (isCompleted || isActive));

          return (
            <div
              key={step.label}
              className={cn(
                'grid min-w-[132px] flex-1 grid-cols-[1fr_auto] items-start',
                isLast && 'min-w-[116px] flex-none grid-cols-1',
              )}
            >
              <div className="flex flex-col items-center gap-2 text-center">
                <div
                  className={cn(
                    'flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all duration-300',
                    isCompleted && 'bg-emerald-50 shadow-sm shadow-emerald-200',
                    isActive && 'bg-surface-subtle shadow-sm shadow-slate-300',
                  )}
                >
                  <div
                    className={cn(
                      'flex h-8 w-8 items-center justify-center rounded-full border-2 transition-all duration-300',
                      isCompleted && 'border-emerald-500 bg-emerald-500',
                      isActive && 'border-slate-900 bg-slate-900',
                      !isCompleted && !isActive && 'border-gray-200 bg-white',
                    )}
                  >
                    {isCompleted ? (
                      <Check className="h-4 w-4 text-white" strokeWidth={3} />
                    ) : isActive ? (
                      <CircleDot className="h-4 w-4 text-white" strokeWidth={3} />
                    ) : (
                      <div className="h-2 w-2 rounded-full bg-gray-200" />
                    )}
                  </div>
                </div>
                <div className="flex min-h-[38px] flex-col items-center gap-1">
                  <span
                    className={cn(
                      'whitespace-nowrap text-xs font-semibold leading-none tracking-wide',
                      isCompleted && 'text-emerald-600',
                      isActive && 'text-slate-900',
                      !isCompleted && !isActive && 'text-muted-foreground',
                    )}
                  >
                    {step.label}
                  </span>
                  {shouldShowTimestamp ? (
                    <span className="whitespace-nowrap text-[11px] font-medium leading-tight text-muted-foreground">
                      {formatDate(String(timestamp), { showTime: true })}
                    </span>
                  ) : (
                    <span className="h-[14px]" aria-hidden />
                  )}
                </div>
              </div>

              {!isLast ? (
                <div className="pt-4">
                  <div
                    className={cn(
                      'h-0.5 min-w-10 rounded-full transition-all duration-500 sm:min-w-16 md:min-w-24 lg:min-w-28',
                      index < currentStep ? 'bg-emerald-400' : 'bg-gray-200',
                    )}
                  />
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
