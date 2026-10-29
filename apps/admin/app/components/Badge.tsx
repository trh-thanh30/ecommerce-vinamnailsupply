import { badgeVariants, type BadgeProps } from '@repo/ui/badge';
import { cn } from '@repo/ui/lib/utils';

type AdminBadgeProps = Omit<BadgeProps, 'variant'> & { variant?: BadgeProps['variant'] | 'accent' };

const colors: Partial<Record<NonNullable<AdminBadgeProps['variant']>, string>> = {
  accent: 'bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300',
  success: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  warning: 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
  error: 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300',
  destructive:
    'bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-950 dark:text-red-300 dark:hover:bg-red-900',
  pending: 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
  info: 'bg-sky-50 text-sky-700 dark:bg-sky-950 dark:text-sky-300',
  secondary:
    'bg-slate-100 text-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-800',
};

/** Shared Admin badge shape and soft semantic colors, independent of storefront badges. */
export function Badge({ className, variant, ...props }: AdminBadgeProps) {
  return (
    <span
      {...props}
      className={cn(
        badgeVariants({ variant: variant === 'accent' ? 'secondary' : variant }),
        className,
        'h-auto rounded-md border-0 px-2 py-1 text-xs font-medium normal-case tracking-normal shadow-none',
        colors[variant ?? 'default'],
      )}
    />
  );
}
