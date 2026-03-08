'use client';

import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import Link from 'next/link';

interface CheckoutStepsProps {
  currentStep: 1 | 2 | 3;
}

export default function CheckoutSteps({ currentStep }: CheckoutStepsProps) {
  const steps = [
    { id: 1, label: 'Shopping Cart', path: '/cart' },
    { id: 2, label: 'Checkout Details', path: '/checkout' },
    { id: 3, label: 'Order Complete', path: '/checkout/order' },
  ];

  return (
    <div className="max-w-4xl mx-auto mb-20 px-4">
      <div className="flex items-center justify-between relative">
        {/* Progress Background Track */}
        <div className="absolute top-6 left-0 w-full h-1 bg-zinc-100/50 -translate-y-1/2 z-0 rounded-full overflow-hidden">
          <div className="w-full h-full bg-zinc-200/50" />
        </div>

        {/* Animated Progress Fill */}
        <div
          className="absolute top-6 left-0 h-1 bg-linear-to-r from-pink-400 to-pink-600 -translate-y-1/2 z-0 transition-all duration-1000 cubic-bezier(0.4, 0, 0.2, 1) rounded-full shadow-[0_0_15px_rgba(236,72,153,0.3)]"
          style={{ width: `${((currentStep - 1) / (steps.length - 1)) * 100}%` }}
        />

        {steps.map((step) => {
          const isActive = step.id <= currentStep;
          const isCurrent = step.id === currentStep;
          const isClickable = step.id < currentStep;

          const StepContent = (
            <>
              <div
                className={cn(
                  'w-12 h-12 rounded-full flex items-center justify-center border-2 transition-all duration-700 ease-[cubic-bezier(0.34,1.56,0.64,1)] relative z-10',
                  isActive
                    ? 'bg-white border-pink-500 text-pink-500 shadow-[0_10px_25px_-5px_rgba(236,72,153,0.2)]'
                    : 'bg-white border-zinc-100 text-zinc-300',
                  isClickable && 'group-hover:bg-pink-50 group-hover:scale-110 cursor-pointer',
                )}
              >
                <div
                  className={cn(
                    'absolute inset-0 rounded-full transition-all duration-700',
                    isCurrent ? 'bg-pink-500/10 blur-md scale-125' : 'opacity-0',
                  )}
                />

                {step.id < currentStep ? (
                  <Check
                    size={20}
                    strokeWidth={3}
                    className="animate-in fade-in zoom-in duration-500"
                  />
                ) : (
                  <span
                    className={cn(
                      'text-lg font-bold transition-all duration-500',
                      isCurrent ? 'scale-110' : 'scale-100',
                    )}
                  >
                    {step.id}
                  </span>
                )}
              </div>

              <div className="mt-4 flex flex-col items-center">
                <span
                  className={cn(
                    'whitespace-nowrap text-[15px] font-bold uppercase tracking-[0.2em] transition-all duration-500',
                    isActive ? 'text-zinc-900' : 'text-zinc-400',
                    isClickable && 'group-hover:text-pink-600 cursor-pointer',
                  )}
                >
                  {step.label}
                </span>
                {isCurrent && (
                  <div className="w-1 h-1 bg-pink-500 rounded-full mt-1 animate-pulse" />
                )}
              </div>
            </>
          );

          return (
            <div key={step.id} className="relative z-10 flex flex-col items-center group">
              {isClickable ? (
                <Link href={step.path} className="flex flex-col items-center outline-none">
                  {StepContent}
                </Link>
              ) : (
                <div className="flex flex-col items-center">{StepContent}</div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
