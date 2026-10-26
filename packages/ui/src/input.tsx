import * as React from 'react';

import { cn } from './lib/utils';

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        // Base
        'file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground dark:bg-input/30 border-input h-9 w-full min-w-0 rounded-sm border bg-transparent px-3 py-1 text-base shadow-xs transition-[color,border-color,box-shadow] duration-150 outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
        // Normal focus ring
        'focus-visible:border-ring focus-visible:ring-ring/25 focus-visible:ring-1',
        // Error state — always red regardless of focus
        'aria-invalid:border-red-500 aria-invalid:text-red-600 aria-invalid:placeholder:text-red-400',
        // Error + focused — red ring glow
        'aria-invalid:focus-visible:ring-red-500/30',
        className,
      )}
      {...props}
    />
  );
}

export { Input };
