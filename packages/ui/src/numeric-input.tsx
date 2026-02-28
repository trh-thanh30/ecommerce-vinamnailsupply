'use client';

import { formatNumeric, parseNumeric } from '@repo/shared';
import * as React from 'react';
import { cn } from './lib/utils';

export interface NumericInputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'onChange' | 'value'
> {
  value?: number;
  onValueChange?: (value: number) => void;
  prefix?: string;
  suffix?: string;
}

const NumericInput = React.forwardRef<HTMLInputElement, NumericInputProps>(
  ({ className, value, onValueChange, prefix, suffix, ...props }, ref) => {
    const [displayValue, setDisplayValue] = React.useState<string>(formatNumeric(value));

    React.useEffect(() => {
      setDisplayValue(formatNumeric(value));
    }, [value]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const rawValue = e.target.value;
      // Remove all non-digits to get raw numeric string
      const cleanValue = rawValue.replace(/[^\d]/g, '');

      const formatted = formatNumeric(cleanValue);
      setDisplayValue(formatted);

      const numericValue = parseNumeric(formatted);
      onValueChange?.(numericValue);
    };

    return (
      <div className="relative w-full">
        {prefix && (
          <span className="absolute left-3 top-2.5 text-sm text-muted-foreground pointer-events-none">
            {prefix}
          </span>
        )}
        <input
          {...props}
          ref={ref}
          type="text"
          value={displayValue}
          onChange={handleChange}
          className={cn(
            'file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground dark:bg-input/30 border-input h-9 w-full min-w-0 rounded-sm border bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
            prefix && 'pl-7',
            suffix && 'pr-7',
            // Normal focus ring
            '[&:not([aria-invalid="true"])]:focus-visible:border-ring',
            '[&:not([aria-invalid="true"])]:focus-visible:ring-ring/50',
            '[&:not([aria-invalid="true"])]:focus-visible:ring-[3px]',
            // Error state
            'aria-invalid:border-red-500 aria-invalid:text-red-600 aria-invalid:placeholder:text-red-400',
            'aria-invalid:focus-visible:ring-red-500/30 aria-invalid:focus-visible:ring-[3px]',
            className,
          )}
        />
        {suffix && (
          <span className="absolute right-3 top-2.5 text-sm text-muted-foreground pointer-events-none">
            {suffix}
          </span>
        )}
      </div>
    );
  },
);

NumericInput.displayName = 'NumericInput';

export { NumericInput };
