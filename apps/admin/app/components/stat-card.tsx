import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { cn } from '@repo/ui/lib/utils';
import { Skeleton } from '@repo/ui/skeleton';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface StatCardProps {
  title: string;
  value: ReactNode;
  icon: LucideIcon;
  description?: ReactNode;
  suffix?: ReactNode;
  tone?: 'warning';
  children?: ReactNode;
}

const headerClassName =
  'flex flex-row items-center justify-between gap-3 space-y-0 p-4 pb-2 md:p-4 md:pb-2';

export function StatCard({
  title,
  value,
  icon: Icon,
  description,
  suffix,
  tone,
  children,
}: StatCardProps) {
  return (
    <Card
      className={cn(
        'min-w-0 border-border/70 shadow-none',
        tone === 'warning' && 'border-amber-300',
      )}
    >
      <CardHeader className={headerClassName}>
        <CardTitle className="min-w-0 text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </CardHeader>
      <CardContent className="p-4 pt-0">
        <div
          className={cn(
            'break-words text-2xl font-semibold tracking-tight tabular-nums',
            tone === 'warning' && 'text-amber-600',
          )}
        >
          {value}
          {suffix ? (
            <span className="ml-1 text-sm font-normal text-muted-foreground">{suffix}</span>
          ) : null}
        </div>
        {description ? <p className="mt-1 text-xs text-muted-foreground">{description}</p> : null}
        {children}
      </CardContent>
    </Card>
  );
}

export function StatCardSkeleton() {
  return (
    <Card className="min-w-0 border-border/70 shadow-none" aria-hidden="true">
      <CardHeader className={headerClassName}>
        <Skeleton className="h-4 w-24 max-w-full" />
        <Skeleton className="h-4 w-4 shrink-0" />
      </CardHeader>
      <CardContent className="p-4 pt-0">
        <Skeleton className="h-8 w-32 max-w-full" />
        <Skeleton className="mt-2 h-4 w-40 max-w-full" />
      </CardContent>
    </Card>
  );
}
