'use client';

import { cn } from '@/lib/utils';
import { Check } from 'lucide-react';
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

  const currentStepData = steps.find((s) => s.id === currentStep) || steps[0];

  return (
    <div className="max-w-4xl mx-auto mb-12 md:mb-20 px-4">
      {/* Mobile View: Simple current step indicator */}
      <div className="flex md:hidden flex-col items-center justify-center py-4 bg-primary-50 rounded-md border border-primary-100">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-primary-400 bg-white shadow-sm shadow-primary-50">
            <span className="text-primary-400 font-medium text-xs">{currentStep}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-primary-400 font-medium uppercase tracking-widest">
              Step {currentStep} of {steps.length}
            </span>
            <span className="text-sm font-medium text-primary-400 uppercase tracking-wider">
              {currentStepData?.label}
            </span>
          </div>
        </div>
        {/* Simple progress bar for mobile */}
        <div className="w-48 h-1 bg-primary-200 mt-4 rounded-full overflow-hidden">
          <div
            className="h-full bg-primary-400 transition-all duration-700 ease-out"
            style={{ width: `${(currentStep / steps.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Desktop View: Full steps with progress line */}
      <div className="hidden md:flex items-center justify-between relative">
        {/* Progress Background Track */}
        <div className="absolute top-6 left-0 w-full h-1 bg-zinc-100/50 -translate-y-1/2 z-0 rounded-full overflow-hidden">
          <div className="w-full h-full bg-zinc-200/50" />
        </div>

        {/* Animated Progress Fill */}
        <div
          className="absolute top-6 left-0 h-1 bg-primary-400 -translate-y-1/2 z-0 transition-all duration-1000 cubic-bezier(0.4, 0, 0.2, 1) rounded-full shadow-primary-50"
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
                    ? 'border-primary-400 bg-white text-primary-400 shadow-sm shadow-primary-50'
                    : 'bg-white border-zinc-100 text-zinc-300',
                  isClickable && 'group-hover:bg-zinc-50 group-hover:scale-110 cursor-pointer',
                )}
              >
                <div
                  className={cn(
                    'absolute inset-0 rounded-full transition-all duration-700',
                    isCurrent ? 'bg-primary-50 blur-md scale-125' : 'opacity-0',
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
                      'text-lg font-medium transition-all duration-500',
                      isCurrent ? 'scale-110 text-primary-400' : 'scale-100',
                    )}
                  >
                    {step.id}
                  </span>
                )}
              </div>

              <div className="mt-4 flex flex-col items-center">
                <span
                  className={cn(
                    'whitespace-nowrap text-[15px] font-medium uppercase tracking-[0.2em] transition-all duration-500',
                    isActive ? 'text-primary-400' : 'text-zinc-400',
                    isClickable && 'group-hover:text-primary-400 cursor-pointer',
                  )}
                >
                  {step.label}
                </span>
                {isCurrent && (
                  <div className="w-1 h-1 bg-primary-500 rounded-full mt-1 animate-pulse" />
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
