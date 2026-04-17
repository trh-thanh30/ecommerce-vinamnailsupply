'use client';

import * as CheckboxPrimitive from '@radix-ui/react-checkbox';
import { Check } from 'lucide-react';
import * as React from 'react';

import { cn } from './lib/utils';

const Checkbox = React.forwardRef<
  React.ElementRef<typeof CheckboxPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root>
>(({ className, ...props }, ref) => (
  <CheckboxPrimitive.Root
    ref={ref}
    className={cn(
      'peer relative flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-sm border border-primary-200 bg-white text-primary-50 shadow-sm outline-none transition-all duration-200 ease-out hover:border-primary-300 hover:shadow-[0_0_0_4px_rgba(0,0,0,0.03)] focus-visible:ring-2 focus-visible:ring-primary-200/70 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:scale-105 data-[state=checked]:border-primary-400 data-[state=checked]:bg-primary-400 data-[state=checked]:shadow-[0_8px_18px_-10px_rgba(251,146,60,0.9)] data-[state=unchecked]:hover:-translate-y-px',
      className,
    )}
    {...props}
  >
    <CheckboxPrimitive.Indicator
      className={cn(
        'flex items-center justify-center text-current transition-all duration-200 data-[state=checked]:animate-in data-[state=checked]:zoom-in-50',
      )}
    >
      <Check className="h-4 w-4" strokeWidth={3} />
    </CheckboxPrimitive.Indicator>
  </CheckboxPrimitive.Root>
));
Checkbox.displayName = CheckboxPrimitive.Root.displayName;

export { Checkbox };
